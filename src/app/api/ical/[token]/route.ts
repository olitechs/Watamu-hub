import { z } from "zod";

import { apiError } from "@/lib/api";
import { addDays, generateIcal, todayInTimeZone } from "@/lib/ical";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * `GET /api/ical/[token].ics` — the owner's merged availability feed.
 *
 * The token is a 192-bit secret stored in `villas.export_token`; rotating it
 * from the owner dashboard immediately revokes the old URL. The response
 * contains only all-day "Unavailable" blocks — no guest names, sources,
 * prices or booking ids — so it is safe to subscribe Airbnb/Booking.com to.
 *
 * Uses the service-role client because no user session exists on a calendar
 * subscription request; the secret token itself is the capability.
 *
 * Errors use the shared JSON envelope (`apiError`) with `no-store` headers so
 * a mistyped or revoked token is never cached. Success stays `text/calendar`.
 */

const PAST_DAYS = 30;
const MAX_EXPORT_EVENTS = 1000;

const tokenSchema = z
  .string()
  .regex(/^[a-f0-9]{48}$/, "Invalid export token");

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token: rawToken } = await params;
  // The route segment matches both /api/ical/<token>.ics and /api/ical/<token>.
  const stripped = rawToken.endsWith(".ics")
    ? rawToken.slice(0, -4)
    : rawToken;

  const tokenResult = tokenSchema.safeParse(stripped);
  if (!tokenResult.success) {
    return apiError(404, "not_found", "Not found", NO_STORE_HEADERS);
  }
  const token = tokenResult.data;

  const admin = createAdminClient();
  if (!admin) {
    return apiError(
      503,
      "supabase_unconfigured",
      "Villa Sync is not configured",
      NO_STORE_HEADERS,
    );
  }

  const { data: villaData, error: villaError } = await admin
    .from("villas")
    .select("id, name, slug")
    .eq("export_token", token)
    .maybeSingle();

  if (villaError) {
    console.error(
      "[api/ical] villa lookup failed",
      JSON.stringify({ code: villaError.code, message: villaError.message }),
    );
    return apiError(
      500,
      "calendar_failed",
      "Couldn't build the calendar right now",
      NO_STORE_HEADERS,
    );
  }
  if (!villaData) {
    return apiError(404, "not_found", "Not found", NO_STORE_HEADERS);
  }

  const villa = villaData as unknown as {
    id: string;
    name: string;
    slug: string;
  };

  const since = addDays(todayInTimeZone(), -PAST_DAYS);
  const { data: bookingData, error: bookingError } = await admin
    .from("villa_bookings")
    .select("id, start_date, end_date")
    .eq("villa_id", villa.id)
    .gte("end_date", since)
    .order("start_date", { ascending: true })
    .limit(MAX_EXPORT_EVENTS);

  if (bookingError) {
    console.error(
      "[api/ical] bookings lookup failed",
      JSON.stringify({ code: bookingError.code, message: bookingError.message }),
    );
    return apiError(
      500,
      "calendar_failed",
      "Couldn't build the calendar right now",
      NO_STORE_HEADERS,
    );
  }

  const rows = (bookingData ?? []) as unknown as Array<{
    id: string;
    start_date: string;
    end_date: string;
  }>;

  const body = generateIcal(
    rows.map((row) => ({
      uid: row.id,
      startDate: row.start_date,
      endDate: row.end_date,
    })),
    { calendarName: `${villa.name} availability` },
  );

  return new Response(body, {
    status: 200,
    headers: {
      ...NO_STORE_HEADERS,
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="watamu-${villa.slug}-availability.ics"`,
    },
  });
}
