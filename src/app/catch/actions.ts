"use server";

import { randomUUID } from "crypto";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";

import {
  CATCH_PHOTO_TYPES,
  MAX_CATCH_PHOTO_BYTES,
  catchPhotoExtension,
  catchSchema,
  normalisedCatchPhone,
  roundQuantityKg,
} from "@/lib/catch-schema";
import { checkRateLimit } from "@/lib/ratelimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface SubmitCatchResult {
  ok: boolean;
  /** False when Supabase isn't configured / unreachable — UI offers WhatsApp fallback. */
  saved: boolean;
  errors?: Record<string, string[]>;
}

async function clientIp(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return list.get("x-real-ip") ?? "unknown";
}

/**
 * "Post today's catch" submission.
 *
 * Validates with the shared Zod schema, rate-limits by hashed IP (5 posts /
 * 10 min), normalises the phone to +254, validates the optional photo
 * (JPG/PNG/WebP, 5 MB max), uploads it to the public `catch-photos` Storage
 * bucket, then inserts an auto-approved listing. The table defaults
 * `expires_at` to now() + 24 hours; RLS enforces approved status and a
 * maximum 24-hour window.
 *
 * When Supabase is not configured or an upload/insert fails, returns
 * `ok: true, saved: false` so the form offers the prefilled WhatsApp fallback.
 */
export async function submitCatch(
  _prev: SubmitCatchResult | null,
  formData: FormData,
): Promise<SubmitCatchResult> {
  const parsed = catchSchema.safeParse({
    sellerName: formData.get("sellerName") ?? "",
    phone: formData.get("phone") ?? "",
    species: formData.get("species") ?? "",
    pricePerKg: formData.get("pricePerKg") ?? "",
    quantityKg: formData.get("quantityKg") ?? "",
    landingSite: formData.get("landingSite") ?? "",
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
    if (!CATCH_PHOTO_TYPES.includes(photoEntry.type as never)) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be a JPG, PNG or WebP image"] },
      };
    }
    if (photoEntry.size > MAX_CATCH_PHOTO_BYTES) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be 5 MB or smaller"] },
      };
    }
    photo = photoEntry;
  }

  // Rate limit: 5 catch posts per 10 minutes per IP.
  const ip = await clientIp();
  const { allowed } = await checkRateLimit({
    action: "catch-listing",
    key: ip,
    max: 5,
    windowSeconds: 600,
  });
  if (!allowed) {
    return {
      ok: false,
      saved: false,
      errors: {
        _rate: [
          "You've posted several catches just now. Please wait a few minutes, then try again.",
        ],
      },
    };
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    console.warn("[catch] Supabase env not set; listing not persisted.");
    return { ok: true, saved: false };
  }

  // Upload the optional photo to the public `catch-photos` bucket.
  let photoPath: string | null = null;
  if (photo) {
    const ext = catchPhotoExtension(photo.type);
    if (!ext) {
      return {
        ok: false,
        saved: false,
        errors: { photo: ["Photo must be a JPG, PNG or WebP image"] },
      };
    }
    photoPath = `catches/${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await photo.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("catch-photos")
      .upload(photoPath, bytes, {
        contentType: photo.type,
        upsert: false,
      });
    if (uploadError) {
      console.error(
        "[catch] photo upload failed",
        JSON.stringify({ message: uploadError.message }),
      );
      return { ok: true, saved: false };
    }
  }

  const { error } = await supabase.from("catch_listings").insert({
    seller_name: parsed.data.sellerName,
    phone: normalisedCatchPhone(parsed.data.phone),
    species: parsed.data.species,
    price_per_kg: Math.round(parsed.data.pricePerKg),
    quantity_kg: roundQuantityKg(parsed.data.quantityKg),
    landing_site: parsed.data.landingSite,
    photo_path: photoPath,
    status: "approved",
  });

  if (error) {
    console.error(
      "[catch] insert failed",
      JSON.stringify({
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      }),
    );
    // Best-effort cleanup so a failed insert doesn't leave an orphaned photo;
    // `/api/cron/purge` also sweeps orphaned files.
    if (photoPath) {
      const admin = createAdminClient();
      if (admin) {
        await admin.storage.from("catch-photos").remove([photoPath]);
      }
    }
    return { ok: true, saved: false };
  }

  revalidateTag("catch-listings", "max");
  return { ok: true, saved: true };
}
