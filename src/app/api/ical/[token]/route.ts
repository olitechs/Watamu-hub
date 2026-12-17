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
 */

const TOKEN_RE = /^[a-f0-9]{48}$/;
const PAST_DAYS = 30;
const MAX_EXPORT_EVENTS = 1000;

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

function textResponse(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: { ...NO_STORE_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token: rawToken } = await params;
  // The route segment matches both /api/ical/<token>.ics and /api/ical/<token>.
  const token = rawToken.endsWith(".ics")
    ? rawToken.slice(0, -4)
    : rawToken;

  if (!TOKEN_RE.test(token)) {
    return textResponse("Not found", 404);
  }

  const admin = createAdminClient();
  if (!admin) {
    return textResponse("Villa Sync is not configured", 503);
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
    return textResponse("Couldn't build the calendar right now", 500);
  }
  if (!villaData) {
    return textResponse("Not found", 404);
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
    return textResponse("Couldn't build the calendar right now", 500);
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
