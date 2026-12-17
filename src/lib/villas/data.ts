import "server-only";

import { createSupabaseServerAuthClient } from "@/lib/supabase/ssr";
import type { BookingRow, SourceRow, VillaRow } from "@/lib/villas/types";

export type OwnerDashboardResult =
  | {
      ok: true;
      villa: VillaRow | null;
      sources: SourceRow[];
      bookings: BookingRow[];
    }
  | { ok: false; message: string };

function logDb(context: string, error: { code?: string; message?: string }) {
  console.error(
    `[villas/data] ${context}`,
    JSON.stringify({ code: error.code, message: error.message }),
  );
}

/**
 * Load the signed-in owner's villa, iCal sources and merged bookings. Uses
 * the cookie-bound client so Row Level Security limits rows to the owner's
 * own villa.
 */
export async function getOwnerDashboard(
  ownerId: string,
): Promise<OwnerDashboardResult> {
  const supabase = await createSupabaseServerAuthClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Villa Sync isn't configured on this deployment yet.",
    };
  }

  const { data: villaData, error: villaError } = await supabase
    .from("villas")
    .select("id, name, slug, export_token, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (villaError) {
    logDb("villa lookup failed", villaError);
    return {
      ok: false,
      message: "Couldn't load your villa just now. Please refresh and try again.",
    };
  }

  if (!villaData) {
    return { ok: true, villa: null, sources: [], bookings: [] };
  }

  const villa = villaData as unknown as VillaRow;

  const [sourcesResult, bookingsResult] = await Promise.all([
    supabase
      .from("villa_ical_sources")
      .select(
        "id, villa_id, source, label, url, last_synced_at, last_attempted_at, last_error, created_at",
      )
      .eq("villa_id", villa.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("villa_bookings")
      .select(
        "id, villa_id, source, start_date, end_date, summary, external_uid, manual, created_at",
      )
      .eq("villa_id", villa.id)
      .order("start_date", { ascending: true })
      .order("end_date", { ascending: true })
      .limit(1000),
  ]);

  if (sourcesResult.error || bookingsResult.error) {
    if (sourcesResult.error) logDb("sources lookup failed", sourcesResult.error);
    if (bookingsResult.error) logDb("bookings lookup failed", bookingsResult.error);
    return {
      ok: false,
      message: "Couldn't load your calendar just now. Please refresh and try again.",
    };
  }

  return {
    ok: true,
    villa,
    sources: (sourcesResult.data ?? []) as unknown as SourceRow[],
    bookings: (bookingsResult.data ?? []) as unknown as BookingRow[],
  };
}
