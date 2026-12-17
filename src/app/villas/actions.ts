"use server";

import { randomBytes } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isUuid } from "@/lib/admin/schemas";
import { checkRateLimit } from "@/lib/ratelimit";
import { RATE_LIMITS } from "@/lib/rate-limits";
import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";
import { requireOwnerAction, type OwnerUser } from "@/lib/villas/dal";
import {
  fetchErrorMessage,
  resolveSafeIcalUrl,
} from "@/lib/villas/fetch-ical";
import {
  icalSourceSchema,
  manualBookingSchema,
  slugifyVillaName,
  villaNameSchema,
} from "@/lib/villas/schemas";
import {
  DASHBOARD_SYNC_INTERVAL_MS,
  syncVillaSources,
} from "@/lib/villas/sync";
import type { SourceRow, VillaRow } from "@/lib/villas/types";

/**
 * Villa Sync server actions.
 *
 * Every action starts with `requireOwnerAction()` (Supabase Auth +
 * `profiles.role in ('owner','admin')`) and then uses the cookie-bound
 * client, so Row Level Security independently restricts every read/write to
 * the owner's own villa. No action trusts a villa id from the form: the
 * owner's villa is resolved from their session. The service-role client is
 * never used here — only the sync engine on the protected cron endpoint needs
 * it.
 */

export interface VillaActionResult {
  ok: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  /** Submitted values echoed back so forms keep them on validation errors. */
  values?: Record<string, string>;
  attempted?: boolean;
  synced?: number;
  failed?: number;
  skipped?: number;
  imported?: number;
  removed?: number;
}

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formValues(formData: FormData, keys: string[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of keys) values[key] = str(formData, key);
  return values;
}

function zodErrors(error: {
  issues: Array<{ path: PropertyKey[]; message: string }>;
}): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

function validationFailure(
  error: { issues: Array<{ path: PropertyKey[]; message: string }> },
  values: Record<string, string>,
  message = "Please check the highlighted fields.",
): VillaActionResult {
  return { ok: false, message, errors: zodErrors(error), values };
}

function logDb(
  context: string,
  error: { code?: string; message?: string; details?: string; hint?: string },
) {
  console.error(
    `[villas/actions] ${context}`,
    JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    }),
  );
}

function dbFailure(context: string, error: { code?: string; message?: string }): VillaActionResult {
  logDb(context, error);
  return {
    ok: false,
    message: "That change couldn't be saved just now. Please try again.",
  };
}

type Authorized =
  | { ok: true; owner: OwnerUser; supabase: SupabaseClient }
  | { ok: false; result: VillaActionResult };

async function authorizeOwner(): Promise<Authorized> {
  const owner = await requireOwnerAction();
  if (!owner) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "You must be signed in as a villa owner to do that.",
      },
    };
  }
  const supabase = await createSupabaseServerAuthClient();
  if (!supabase) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "Supabase is not configured, so nothing was saved.",
      },
    };
  }
  return { ok: true, owner, supabase };
}

type VillaLookup =
  | { ok: true; villa: VillaRow | null }
  | { ok: false; result: VillaActionResult };

async function getOwnedVilla(
  supabase: SupabaseClient,
  ownerId: string,
): Promise<VillaLookup> {
  const { data, error } = await supabase
    .from("villas")
    .select("id, name, slug, export_token, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) {
    logDb("villa lookup failed", error);
    return {
      ok: false,
      result: {
        ok: false,
        message: "Couldn't load your villa just now. Please refresh and try again.",
      },
    };
  }
  return { ok: true, villa: (data as unknown as VillaRow | null) ?? null };
}

function revalidateVillas() {
  revalidatePath("/villas/dashboard");
  revalidatePath("/villas");
}

// ---------------------------------------------------------------------------
// Onboarding
// ---------------------------------------------------------------------------

export async function createVillaAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const values = formValues(formData, ["name"]);
  const parsed = villaNameSchema.safeParse({ name: str(formData, "name") });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const existing = await getOwnedVilla(supabase, owner.id);
  if (!existing.ok) return existing.result;
  if (existing.villa) {
    revalidatePath("/villas/dashboard");
    return {
      ok: false,
      message: "You already have a villa — refreshing your dashboard.",
    };
  }

  const baseSlug = slugifyVillaName(parsed.data.name);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug =
      attempt === 0
        ? baseSlug
        : `${baseSlug}-${randomBytes(2).toString("hex")}`;
    const { error } = await supabase.from("villas").insert({
      owner_id: owner.id,
      name: parsed.data.name,
      slug,
    });
    if (!error) {
      revalidateVillas();
      redirect("/villas/dashboard?created=1");
    }
    // Unique slug collision — retry with a short random suffix.
    if (error.code === "23505") continue;
    return dbFailure("villa insert failed", error);
  }

  return {
    ok: false,
    message: "Couldn't find an available URL for that villa name. Try a slightly different name.",
    values,
  };
}

// ---------------------------------------------------------------------------
// iCal sources
// ---------------------------------------------------------------------------

const SOURCE_COLUMNS =
  "id, villa_id, source, label, url, last_synced_at, last_attempted_at, last_error, created_at";

export async function addSourceAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const values = formValues(formData, ["source", "url"]);
  const parsed = icalSourceSchema.safeParse({
    source: str(formData, "source"),
    url: str(formData, "url"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return {
      ok: false,
      message: "Create your villa first, then add your calendar links.",
      values,
    };
  }
  const villa = lookup.villa;

  // Fail fast on private/loopback hosts before anything is stored.
  let resolvedUrl: string;
  try {
    const resolved = await resolveSafeIcalUrl(parsed.data.url);
    resolvedUrl = resolved.url.toString();
  } catch (error) {
    const message = fetchErrorMessage(error);
    return {
      ok: false,
      message,
      errors: { url: [message] },
      values,
    };
  }

  const { data, error } = await supabase
    .from("villa_ical_sources")
    .insert({
      villa_id: villa.id,
      source: parsed.data.source,
      url: resolvedUrl,
    })
    .select(SOURCE_COLUMNS)
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "That calendar link is already connected.",
        errors: { url: ["That calendar URL is already added."] },
        values,
      };
    }
    return dbFailure("source insert failed", error);
  }

  const row = data as unknown as SourceRow;
  let syncNote = "";
  try {
    const summary = await syncVillaSources(supabase, villa.id, {
      minIntervalMs: DASHBOARD_SYNC_INTERVAL_MS,
    });
    const result = summary.results.find((item) => item.sourceId === row.id);
    if (result?.ok) {
      syncNote =
        result.imported > 0
          ? ` Synced ${result.imported} booking${result.imported === 1 ? "" : "s"}.`
          : " Synced — no bookings in that feed yet.";
    } else {
      syncNote = ` Added, but the first sync failed: ${result?.error ?? "unknown error"}`;
    }
  } catch {
    syncNote = " Added, but the first sync couldn't run. Use Sync now to retry.";
  }

  revalidateVillas();
  return {
    ok: true,
    message: `Calendar source connected.${syncNote}`,
  };
}

export async function removeSourceAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const sourceId = str(formData, "sourceId");
  if (!isUuid(sourceId)) {
    return { ok: false, message: "That calendar source no longer exists." };
  }

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return { ok: false, message: "No villa found for your account." };
  }

  // Deleting the source cascades to its synced bookings (source_id FK);
  // manual bookings are untouched.
  const { error } = await supabase
    .from("villa_ical_sources")
    .delete()
    .eq("id", sourceId)
    .eq("villa_id", lookup.villa.id);

  if (error) return dbFailure("source delete failed", error);

  revalidateVillas();
  return { ok: true, message: "Calendar source removed." };
}

// ---------------------------------------------------------------------------
// Manual bookings
// ---------------------------------------------------------------------------

export async function addManualBookingAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const values = formValues(formData, ["startDate", "endDate", "summary"]);
  const parsed = manualBookingSchema.safeParse({
    startDate: str(formData, "startDate"),
    endDate: str(formData, "endDate"),
    summary: str(formData, "summary"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return {
      ok: false,
      message: "Create your villa first, then add manual bookings.",
      values,
    };
  }
  const villa = lookup.villa;

  // Count overlapping bookings for a helpful heads-up (overlaps are allowed
  // and surfaced as conflict warnings on the dashboard).
  let overlapCount = 0;
  const { data: overlaps, error: overlapError } = await supabase
    .from("villa_bookings")
    .select("id")
    .eq("villa_id", villa.id)
    .lt("start_date", parsed.data.endDate)
    .gt("end_date", parsed.data.startDate);
  if (overlapError) {
    logDb("manual overlap lookup failed", overlapError);
  } else {
    overlapCount = overlaps?.length ?? 0;
  }

  const summary = parsed.data.summary?.trim() || null;
  const { error } = await supabase.from("villa_bookings").insert({
    villa_id: villa.id,
    source_id: null,
    source: "manual",
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
    summary,
    external_uid: null,
    manual: true,
  });
  if (error) return dbFailure("manual booking insert failed", error);

  revalidateVillas();
  return {
    ok: true,
    message:
      overlapCount > 0
        ? `Manual booking added. Heads up: it overlaps ${overlapCount} existing booking${overlapCount === 1 ? "" : "s"} — see the conflict warning above.`
        : "Manual booking added.",
  };
}

export async function removeManualBookingAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const bookingId = str(formData, "bookingId");
  if (!isUuid(bookingId)) {
    return { ok: false, message: "That booking no longer exists." };
  }

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return { ok: false, message: "No villa found for your account." };
  }

  const { error } = await supabase
    .from("villa_bookings")
    .delete()
    .eq("id", bookingId)
    .eq("villa_id", lookup.villa.id)
    .eq("manual", true);

  if (error) return dbFailure("manual booking delete failed", error);

  revalidateVillas();
  return { ok: true, message: "Manual booking removed." };
}

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

export async function syncNowAction(
  _prev: VillaActionResult | null,
  formData: FormData,
): Promise<VillaActionResult> {
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;
  const mode = str(formData, "mode") === "force" ? "force" : "auto";

  if (mode === "force") {
    const { allowed } = await checkRateLimit({
      ...RATE_LIMITS.villaSyncForce,
      key: owner.id,
    });
    if (!allowed) {
      return {
        ok: false,
        message: "You're syncing a lot — please wait a few minutes and try again.",
        attempted: false,
      };
    }
  }

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return { ok: false, message: "Create your villa first.", attempted: false };
  }

  let summary;
  try {
    summary = await syncVillaSources(supabase, lookup.villa.id, {
      force: mode === "force",
      minIntervalMs: DASHBOARD_SYNC_INTERVAL_MS,
    });
  } catch {
    return {
      ok: false,
      message: "Couldn't reach the sync service just now. Please try again.",
      attempted: false,
    };
  }

  const counts = {
    attempted: summary.attempted > 0,
    synced: summary.synced,
    failed: summary.failed,
    skipped: summary.skipped,
    imported: summary.imported,
    removed: summary.removed,
  };

  if (summary.results.length === 0) {
    return {
      ok: true,
      message: "Add an iCal link first, then sync.",
      ...counts,
    };
  }

  if (summary.attempted === 0) {
    return {
      ok: true,
      message: "Your calendars are already up to date.",
      ...counts,
    };
  }

  revalidateVillas();

  if (summary.failed > 0) {
    return {
      ok: false,
      message:
        summary.synced > 0
          ? `${summary.synced} calendar${summary.synced === 1 ? "" : "s"} synced, ${summary.failed} failed. Check the error shown under each source.`
          : "Sync failed. Check the error shown under each source.",
      ...counts,
    };
  }

  const bookingWord = summary.imported === 1 ? "booking date" : "booking dates";
  return {
    ok: true,
    message: `Synced ${summary.synced} calendar${summary.synced === 1 ? "" : "s"} — ${summary.imported} ${bookingWord} updated${summary.removed > 0 ? `, ${summary.removed} removed` : ""}.`,
    ...counts,
  };
}

// ---------------------------------------------------------------------------
// Export token
// ---------------------------------------------------------------------------

export async function rotateExportTokenAction(
  _prev: VillaActionResult | null,
): Promise<VillaActionResult> {
  void _prev;
  const auth = await authorizeOwner();
  if (!auth.ok) return auth.result;
  const { owner, supabase } = auth;

  const lookup = await getOwnedVilla(supabase, owner.id);
  if (!lookup.ok) return lookup.result;
  if (!lookup.villa) {
    return { ok: false, message: "Create your villa first." };
  }

  const { data, error } = await supabase.rpc("rotate_villa_export_token", {
    p_villa_id: lookup.villa.id,
  });
  if (error || typeof data !== "string") {
    if (error) logDb("export token rotation failed", error);
    return {
      ok: false,
      message: "Couldn't rotate the export link just now. Please try again.",
    };
  }

  revalidateVillas();
  return {
    ok: true,
    message: "New export link generated. The old link no longer works.",
  };
}
