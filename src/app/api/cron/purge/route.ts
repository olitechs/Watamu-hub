import { revalidateTag } from "next/cache";

import { apiError, authorizeCron } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Cron purge — `GET /api/cron/purge`.
 *
 * Scheduled once a day in `vercel.json` (Vercel sends
 * `Authorization: Bearer ${CRON_SECRET}`; verified timing-safely in
 * `authorizeCron`). All public reads already filter on `expires_at`, so the
 * board stays correct between runs — this job just reclaims rows and photos.
 *
 * What it does:
 *  1. Physically deletes expired `catch_listings` rows (the public view hides
 *     them even before the purge runs) and expired `status_reports` rows.
 *  2. Deletes the Storage objects for the purged catch listings.
 *  3. Sweeps `catch-photos` for orphaned files that no listing references,
 *     with a 1-hour grace period so a just-uploaded photo can't be deleted
 *     while its listing insert is still in flight.
 *
 * Uses the service-role client (server-only) because Storage admin operations
 * and cross-user deletes bypass RLS.
 */

const PHOTO_BUCKET = "catch-photos";
const PHOTO_PREFIX = "catches";
const ORPHAN_GRACE_MS = 60 * 60 * 1000; // 1 hour
const STORAGE_PAGE_SIZE = 100;
const REMOVE_BATCH_SIZE = 100;
const DB_PAGE_SIZE = 1000;

function logError(context: string, error: { message?: string; code?: string; details?: string; hint?: string }) {
  console.error(
    `[cron/purge] ${context}`,
    JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    }),
  );
}

interface StorageEntry {
  path: string;
  createdAtMs: number | null;
}

async function listCatchPhotos(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
): Promise<{ files: StorageEntry[]; error?: string }> {
  const files: StorageEntry[] = [];
  for (let offset = 0; ; offset += STORAGE_PAGE_SIZE) {
    const { data, error } = await admin.storage.from(PHOTO_BUCKET).list(PHOTO_PREFIX, {
      limit: STORAGE_PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) {
      return { files, error: error.message };
    }
    const entries = data ?? [];
    for (const entry of entries) {
      // Folder placeholders have no id/name file metadata — skip them.
      if (!entry.name || entry.id === null) continue;
      const created = entry.created_at ? Date.parse(entry.created_at) : NaN;
      files.push({
        path: `${PHOTO_PREFIX}/${entry.name}`,
        createdAtMs: Number.isFinite(created) ? created : null,
      });
    }
    if (entries.length < STORAGE_PAGE_SIZE) break;
  }
  return { files };
}

async function fetchReferencedPhotoPaths(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
): Promise<{ paths: Set<string>; error?: string }> {
  const paths = new Set<string>();
  for (let from = 0; ; from += DB_PAGE_SIZE) {
    const { data, error } = await admin
      .from("catch_listings")
      .select("photo_path")
      .not("photo_path", "is", null)
      .range(from, from + DB_PAGE_SIZE - 1);
    if (error) {
      return { paths, error: error.message };
    }
    const rows = (data ?? []) as Array<{ photo_path: string | null }>;
    for (const row of rows) {
      if (row.photo_path) paths.add(row.photo_path);
    }
    if (rows.length < DB_PAGE_SIZE) break;
  }
  return { paths };
}

async function removeObjects(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  paths: string[],
): Promise<{ removed: number; error?: string }> {
  let removed = 0;
  for (let i = 0; i < paths.length; i += REMOVE_BATCH_SIZE) {
    const batch = paths.slice(i, i + REMOVE_BATCH_SIZE);
    const { data, error } = await admin.storage.from(PHOTO_BUCKET).remove(batch);
    if (error) {
      return { removed, error: error.message };
    }
    removed += data?.length ?? batch.length;
  }
  return { removed };
}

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

  const nowIso = new Date().toISOString();

  // 1. Delete expired catch listings (returning photo paths for cleanup).
  const { data: deletedCatches, error: catchDeleteError } = await admin
    .from("catch_listings")
    .delete()
    .lte("expires_at", nowIso)
    .select("id, photo_path");
  if (catchDeleteError) {
    logError("catch delete failed", catchDeleteError);
    return apiError(
      500,
      "purge_failed",
      "Failed to delete expired catch listings",
    );
  }
  const deletedCatchRows = (deletedCatches ?? []) as Array<{
    id: string;
    photo_path: string | null;
  }>;
  const deletedPhotoPaths = deletedCatchRows
    .map((row) => row.photo_path)
    .filter((path): path is string => Boolean(path));

  // 2. Delete expired status reports too (hidden by their view already).
  const { data: deletedReports, error: reportDeleteError } = await admin
    .from("status_reports")
    .delete()
    .lte("expires_at", nowIso)
    .select("id");
  if (reportDeleteError) {
    logError("status report delete failed", reportDeleteError);
    return apiError(
      500,
      "purge_failed",
      "Failed to delete expired status reports",
    );
  }
  const deletedReportRows = deletedReports ?? [];

  // 3. Remove photos belonging to the purged catch rows right away.
  let deletedPhotos = 0;
  if (deletedPhotoPaths.length > 0) {
    const removed = await removeObjects(admin, deletedPhotoPaths);
    deletedPhotos = removed.removed;
    if (removed.error) {
      // Non-fatal: the orphan sweep below will catch any leftovers.
      console.error("[cron/purge] photo removal failed", removed.error);
    }
  }

  // 4. Sweep orphaned catch photos (not referenced by any live listing).
  const { paths: referenced, error: referencedError } =
    await fetchReferencedPhotoPaths(admin);
  if (referencedError) {
    logError("referenced photo lookup failed", { message: referencedError });
    return apiError(
      500,
      "purge_failed",
      "Failed to list referenced catch photos",
    );
  }

  const listed = await listCatchPhotos(admin);
  if (listed.error) {
    logError("storage list failed", { message: listed.error });
    return apiError(
      500,
      "purge_failed",
      "Failed to list catch photos in storage",
    );
  }

  const purgedSet = new Set(deletedPhotoPaths);
  const nowMs = Date.now();
  const orphanPaths = listed.files
    .filter((file) => {
      if (referenced.has(file.path) || purgedSet.has(file.path)) return false;
      // Keep files touched in the last hour in case an insert is in flight.
      if (file.createdAtMs !== null && nowMs - file.createdAtMs < ORPHAN_GRACE_MS) {
        return false;
      }
      return true;
    })
    .map((file) => file.path);

  let purgedOrphanPhotos = 0;
  let orphanRemovalError: string | undefined;
  if (orphanPaths.length > 0) {
    const removed = await removeObjects(admin, orphanPaths);
    purgedOrphanPhotos = removed.removed;
    orphanRemovalError = removed.error;
    if (removed.error) {
      console.error("[cron/purge] orphan removal failed", removed.error);
    }
  }

  revalidateTag("catch-listings", "max");

  return Response.json({
    ok: orphanRemovalError ? false : true,
    deletedCatches: deletedCatchRows.length,
    deletedStatusReports: deletedReportRows.length,
    deletedPhotos,
    purgedOrphanPhotos,
    ...(orphanRemovalError ? { warning: "Some orphaned photos could not be removed" } : {}),
  });
}
