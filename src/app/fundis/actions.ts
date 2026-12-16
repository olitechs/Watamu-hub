"use server";

import { randomUUID } from "crypto";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";

import {
  FUNDI_PHOTO_TYPES,
  MAX_FUNDI_PHOTO_BYTES,
  fundiJoinSchema,
  fundiPhotoExtension,
  normalisedFundiPhone,
  splitList,
} from "@/lib/fundi-schema";
import { hashKey, checkRateLimit } from "@/lib/ratelimit";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface SubmitFundiResult {
  ok: boolean;
  /** False when Supabase isn't configured / unreachable — UI offers WhatsApp fallback. */
  saved: boolean;
  errors?: Record<string, string[]>;
}

export interface VoteFundiResult {
  ok: boolean;
  saved: boolean;
  /** New cached score returned by the database after the vote. */
  score?: number;
  errors?: Record<string, string[]>;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function clientIp(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return list.get("x-real-ip") ?? "unknown";
}

function slugify(input: string): string {
  return (
    input
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "fundi"
  );
}

/**
 * "Join as a fundi" submission.
 *
 * Validates with the shared Zod schema, rate-limits by hashed IP, normalises
 * the phone to +254, validates the optional photo (type + 5 MB limit), uploads
 * it to the `fundi-photos` Storage bucket, then inserts a `pending` profile
 * (RLS enforces pending + score 0) for admin review.
 *
 * When Supabase is not configured or an upload/insert fails, returns
 * `ok: true, saved: false` so the form offers the prefilled WhatsApp fallback.
 */
export async function submitFundi(
  _prev: SubmitFundiResult | null,
  formData: FormData,
): Promise<SubmitFundiResult> {
  const parsed = fundiJoinSchema.safeParse({
    name: formData.get("name") ?? "",
    trade: formData.get("trade") ?? "",
    areas: formData.get("areas") ?? "",
    languages: formData.get("languages") ?? "",
    bio: formData.get("bio") ?? "",
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      saved: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  // Validate the optional photo before doing any work.
  const photoEntry = formData.get("photo");
  let photo: File | null = null;
  if (photoEntry instanceof File && photoEntry.size > 0) {
    if (!FUNDI_PHOTO_TYPES.includes(photoEntry.type as never)) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be a JPG, PNG or WebP image"] },
      };
    }
    if (photoEntry.size > MAX_FUNDI_PHOTO_BYTES) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be 5 MB or smaller"] },
      };
    }
    photo = photoEntry;
  }

  // Rate limit: 3 applications per 10 minutes per IP.
  const ip = await clientIp();
  const { allowed } = await checkRateLimit({
    action: "fundi-join",
    key: ip,
    max: 3,
    windowSeconds: 600,
  });
  if (!allowed) {
    return {
      ok: false,
      saved: false,
      errors: {
        _rate: [
          "You've sent several applications just now. Please wait a few minutes, then try again.",
        ],
      },
    };
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    console.warn("[fundis] Supabase env not set; application not persisted.");
    return { ok: true, saved: false };
  }

  const slug = `${slugify(parsed.data.name)}-${slugify(parsed.data.trade)}-${randomUUID().slice(0, 6)}`;

  // Upload the optional photo to the public `fundi-photos` bucket.
  let photoPath: string | null = null;
  if (photo) {
    const ext = fundiPhotoExtension(photo.type);
    if (!ext) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be a JPG, PNG or WebP image"] },
      };
    }
    photoPath = `fundis/${slug}.${ext}`;
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("fundi-photos")
      .upload(photoPath, bytes, {
        contentType: photo.type,
        upsert: false,
      });
    if (uploadError) {
      console.error(
        "[fundis] photo upload failed",
        JSON.stringify({
          message: uploadError.message,
        }),
      );
      return { ok: true, saved: false };
    }
  }

  const { error } = await supabase.from("fundis").insert({
    slug,
    name: parsed.data.name,
    trade: parsed.data.trade,
    areas: splitList(parsed.data.areas),
    languages: splitList(parsed.data.languages || "English, Kiswahili"),
    bio: parsed.data.bio,
    phone: normalisedFundiPhone(parsed.data.phone),
    photo_path: photoPath,
    status: "pending",
    score: 0,
  });

  if (error) {
    console.error(
      "[fundis] insert failed",
      JSON.stringify({
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      }),
    );
    return { ok: true, saved: false };
  }

  return { ok: true, saved: true };
}

/**
 * Vote "showed up" (+1) or "didn't show up" (-1) on a fundi.
 *
 * The voter is identified by a salted SHA-256 hash of their IP (never stored
 * raw). The vote is rate-limited per IP (20 votes / 10 min) and recorded via
 * the `cast_fundi_vote` RPC — one vote per (fundi, voter hash), with the
 * cached score on `fundis` refreshed atomically.
 */
export async function voteFundi(
  _prev: VoteFundiResult | null,
  formData: FormData,
): Promise<VoteFundiResult> {
  const fundiId = String(formData.get("fundiId") ?? "");
  const rawValue = Number(formData.get("value"));
  if (rawValue !== 1 && rawValue !== -1) {
    return {
      ok: false,
      saved: false,
      errors: { _vote: ["Something went wrong with that vote. Please try again."] },
    };
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    console.warn("[fundis] Supabase env not set; vote not persisted.");
    return { ok: true, saved: false };
  }

  if (!UUID_RE.test(fundiId)) {
    return {
      ok: false,
      saved: false,
      errors: { _vote: ["That fundi profile could not be found."] },
    };
  }

  const ip = await clientIp();
  const { allowed } = await checkRateLimit({
    action: "fundi-vote",
    key: ip,
    max: 20,
    windowSeconds: 600,
  });
  if (!allowed) {
    return {
      ok: false,
      saved: false,
      errors: {
        _rate: ["You're voting a little too fast. Please wait a moment, then try again."],
      },
    };
  }

  const voterHash = hashKey(ip);
  const { data, error } = await supabase.rpc("cast_fundi_vote", {
    p_fundi_id: fundiId,
    p_voter_hash: voterHash,
    p_value: rawValue,
  });

  if (error) {
    console.error(
      "[fundis] vote failed",
      JSON.stringify({
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      }),
    );
    return {
      ok: false,
      saved: false,
      errors: { _vote: ["Could not record your vote right now. Please try again."] },
    };
  }

  revalidateTag("fundis", "max");
  return {
    ok: true,
    saved: true,
    score: typeof data === "number" ? data : Number(data ?? 0),
  };
}
