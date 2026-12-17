import { timingSafeEqual } from "crypto";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { CRON_SYNC_INTERVAL_MS, syncAllSources } from "@/lib/villas/sync";

/**
 * Cron iCal sync — `GET /api/cron/ical`.
 *
 * Protected by `Authorization: Bearer ${CRON_SECRET}` (timing-safe compare),
 * same as /api/cron/purge. Fetches every villa iCal source that hasn't been
 * attempted in the last 30 minutes, reconciles `villa_bookings`, and returns
 * JSON counts. Source URLs and errors stay server-side (never echoed here).
 */

function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { ok: false, error: "CRON_SECRET is not configured" },
      { status: 503 },
    );
  }
  if (!isAuthorized(request, secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return Response.json(
      { ok: false, error: "Supabase service-role client is not configured" },
      { status: 503 },
    );
  }

  try {
    const summary = await syncAllSources(admin, {
      minIntervalMs: CRON_SYNC_INTERVAL_MS,
    });

    if (summary.attempted > 0) {
      revalidatePath("/villas/dashboard");
      revalidatePath("/villas");
    }

    return Response.json({
      ok: summary.ok,
      attempted: summary.attempted,
      synced: summary.synced,
      failed: summary.failed,
      skipped: summary.skipped,
      imported: summary.imported,
      removed: summary.removed,
    });
  } catch (error) {
    console.error(
      "[cron/ical] sync run failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return Response.json(
      { ok: false, error: "Villa Sync run failed" },
      { status: 500 },
    );
  }
}
