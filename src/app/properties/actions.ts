"use server";

import { enquirySchema, normalisedPhone } from "@/lib/enquiry-schema";
import { checkRateLimit } from "@/lib/ratelimit";
import { RATE_LIMITS } from "@/lib/rate-limits";
import { clientIp } from "@/lib/request";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface SubmitEnquiryResult {
  ok: boolean;
  /** False when Supabase isn't configured — the UI still succeeds + offers WhatsApp. */
  saved: boolean;
  errors?: Record<string, string[]>;
}

/**
 * Save a property enquiry to Supabase (`property_enquiries` table).
 *
 * RLS: anon may INSERT (this action), only admins may SELECT — so the anon
 * key is safe to use from the server here. If Supabase env vars are absent
 * the action reports saved=false and the client falls back to WhatsApp-only
 * so no enquiry is ever lost.
 */
export async function submitEnquiry(
  _prev: SubmitEnquiryResult | null,
  formData: FormData,
): Promise<SubmitEnquiryResult> {
  const parsed = enquirySchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? "",
    property: formData.get("property") ?? "",
    message: formData.get("message") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      saved: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  // Rate limit: 5 enquiries per 10 minutes per hashed IP. Same policy record
  // as the other public writes (see src/lib/rate-limits.ts).
  const ip = await clientIp();
  const { allowed } = await checkRateLimit({
    ...RATE_LIMITS.propertyEnquiry,
    key: ip,
  });
  if (!allowed) {
    return {
      ok: false,
      saved: false,
      errors: {
        _rate: [
          "You've sent several enquiries just now. Please wait a few minutes, then try again.",
        ],
      },
    };
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    // No Supabase configured (e.g. local preview) — succeed without saving.
    console.warn("[enquiries] Supabase env not set; enquiry not persisted.");
    return { ok: true, saved: false };
  }

  const { error } = await supabase.from("property_enquiries").insert({
    name: parsed.data.name,
    phone: normalisedPhone(parsed.data.phone),
    email: parsed.data.email || null,
    property_slug: parsed.data.property || null,
    message: parsed.data.message || null,
    source: "properties-page",
  });

  if (error) {
    // Structured server-side log: the insert failed and the enquiry was not
    // persisted. We still return ok so the user gets the WhatsApp fallback
    // instead of a dead form — no enquiry is ever lost.
    console.error(
      "[enquiries] insert failed",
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
