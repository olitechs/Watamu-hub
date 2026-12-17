import { revalidatePath } from "next/cache";

import { apiError, authorizeCron } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { CRON_SYNC_INTERVAL_MS, syncAllSources } from "@/lib/villas/sync";

/**
 * Cron iCal sync — `GET /api/cron/sync-ical`.
 *
 * Scheduled once a day in `vercel.json` (Vercel sends
 * `Authorization: Bearer ${CRON_SECRET}`; verified timing-safely in
 * `authorizeCron`). Also triggered on demand when an owner opens the
 * dashboard or presses **Sync now**, so a daily run is plenty.
 *
 * Fetches every villa iCal source that hasn't been attempted in the last
 * 30 minutes, reconciles `villa_bookings`, and returns JSON counts. Source
 * URLs and fetch errors stay server-side (never echoed here).
 *
 * Responses:
 *   200 `{ ok, attempted, synced, failed, skipped, imported, removed }`
 *   401 `{ ok: false, error: { code: "unauthorized", message } }`
 *   503 `{ ok: false, error: { code, message } }` (missing secret / Supabase)
 *   500 `{ ok: false, error: { code: "sync_failed", message } }`
 */
export async function GET(request: Request) {
  const auth = authorizeCron(request);
  if (!auth.ok) return auth.response;

  const admin = createAdminClient();
  if (!admin) {
    return apiError(
      503,
      "supabase_unconfigured",
      "Supabase service-role client is not configured",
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
      "[cron/sync-ical] sync run failed",
      error instanceof Error ? error.message : "unknown error",
    );
    return apiError(500, "sync_failed", "Villa Sync run failed");
  }
}
