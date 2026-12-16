"use server";

import { reportSchema } from "@/lib/report-schema";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface SubmitReportResult {
  ok: boolean;
  /** False when Supabase isn't configured — the UI still succeeds + offers WhatsApp. */
  saved: boolean;
  errors?: Record<string, string[]>;
}

/**
 * Submit a Status Board entry (outage or "it's back on").
 *
 * Target table: `status_reports` with RLS allowing anon INSERT (matching
 * `property_enquiries`). When Supabase env vars are absent the action
 * reports saved=false and the client falls back to WhatsApp, so the report
 * is never lost — same contract as the property enquiry action.
 */
export async function submitReport(
  _prev: SubmitReportResult | null,
  formData: FormData,
): Promise<SubmitReportResult> {
  const parsed = reportSchema.safeParse({
    utility: formData.get("utility"),
    kind: formData.get("kind"),
    area: formData.get("area") ?? "",
    note: formData.get("note") ?? "",
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      saved: false,
      errors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = getSupabaseServer();
  if (!supabase) {
    // No Supabase configured (e.g. local preview) — succeed without saving.
    console.warn("[status] Supabase env not set; report not persisted.");
    return { ok: true, saved: false };
  }

  const { error } = await supabase.from("status_reports").insert({
    utility: parsed.data.utility,
    status: parsed.data.kind === "back" ? "restored" : "active",
    area: parsed.data.area,
    note: parsed.data.note || null,
    phone: parsed.data.phone || null,
    source: "status-page",
  });

  if (error) {
    // Structured server-side log: the insert failed and the report was not
    // persisted. We still return ok so the user gets the WhatsApp fallback
    // instead of a dead form — no report is ever lost.
    console.error(
      "[status] insert failed",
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