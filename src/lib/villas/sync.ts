import "server-only";

import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { parseIcal } from "@/lib/ical";
import { fetchIcal, IcalFetchError } from "@/lib/villas/fetch-ical";
import type { SourceRow } from "@/lib/villas/types";

/**
 * Villa Sync iCal synchronisation.
 *
 * Each source is fetched with SSRF protection, parsed with the local parser,
 * then reconciled against `villa_bookings`:
 *  - active, non-cancelled events upsert on (source_id, external_uid);
 *  - events that disappeared or became STATUS:CANCELLED are deleted;
 *  - manual bookings (source = 'manual', source_id null) are never touched.
 *
 * `client` is the signed-in owner's cookie client (RLS scoped) for dashboard
 * actions, or the service-role client for the protected cron endpoint.
 */

export const DASHBOARD_SYNC_INTERVAL_MS = 10 * 60 * 1000;
export const CRON_SYNC_INTERVAL_MS = 30 * 60 * 1000;

const UPSERT_CHUNK = 100;
const DELETE_CHUNK = 100;
const PAGE_SIZE = 1000;
const MAX_UID_LENGTH = 300;

class SyncDbError extends Error {}

function logDb(context: string, error: { code?: string; message?: string; details?: string; hint?: string }) {
  console.error(
    `[villas/sync] ${context}`,
    JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    }),
  );
}

function safeMessage(error: unknown): string {
  if (error instanceof IcalFetchError) return error.message;
  if (error instanceof SyncDbError) return error.message;
  return "Couldn't sync that calendar just now";
}

function normalizeUid(uid: string): string {
  if (uid.length <= MAX_UID_LENGTH) return uid;
  const hash = createHash("sha256").update(uid).digest("hex");
  return `sha256:${hash}`;
}

function isStale(source: SourceRow, minIntervalMs: number): boolean {
  if (minIntervalMs <= 0) return true;
  const last = source.last_attempted_at ?? source.last_synced_at;
  if (!last) return true;
  const ms = Date.parse(last);
  if (!Number.isFinite(ms)) return true;
  return Date.now() - ms >= minIntervalMs;
}

export interface SyncSourceResult {
  sourceId: string;
  source: string;
  ok: boolean;
  error?: string;
  imported: number;
  removed: number;
  skipped?: boolean;
}

export interface SyncSummary {
  ok: boolean;
  /** Sources actually fetched during this call. */
  attempted: number;
  synced: number;
  failed: number;
  skipped: number;
  imported: number;
  removed: number;
  results: SyncSourceResult[];
}

function summarize(results: SyncSourceResult[]): SyncSummary {
  const attempted = results.filter((result) => !result.skipped);
  const synced = results.filter((result) => !result.skipped && result.ok).length;
  const failed = results.filter((result) => !result.skipped && !result.ok).length;
  const skipped = results.filter((result) => result.skipped).length;
  return {
    ok: failed === 0,
    attempted: attempted.length,
    synced,
    failed,
    skipped,
    imported: results.reduce((sum, result) => sum + result.imported, 0),
    removed: results.reduce((sum, result) => sum + result.removed, 0),
    results,
  };
}

async function syncSource(
  client: SupabaseClient,
  source: SourceRow,
): Promise<SyncSourceResult> {
  const now = new Date().toISOString();

  try {
    const { text } = await fetchIcal(source.url);

    let parsed;
    try {
      parsed = parseIcal(text);
    } catch {
      throw new IcalFetchError(
        "That link didn't return an iCalendar feed",
        "invalid_calendar",
      );
    }

    // Active events, de-duplicated by the normalised external UID (last wins,
    // matching the parser's duplicate-UID rule).
    const byUid = new Map<
      string,
      { start_date: string; end_date: string; summary: string | null }
    >();
    for (const event of parsed) {
      if (event.cancelled) continue;
      if (event.startDate >= event.endDate) continue;
      const uid = normalizeUid(event.uid);
      byUid.set(uid, {
        start_date: event.startDate,
        end_date: event.endDate,
        summary: event.summary ? event.summary.slice(0, 200) : null,
      });
    }

    const rows = Array.from(byUid.entries()).map(([external_uid, value]) => ({
      villa_id: source.villa_id,
      source_id: source.id,
      source: source.source,
      start_date: value.start_date,
      end_date: value.end_date,
      summary: value.summary,
      external_uid,
      manual: false,
      updated_at: now,
    }));

    for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
      const chunk = rows.slice(i, i + UPSERT_CHUNK);
      const { error } = await client
        .from("villa_bookings")
        .upsert(chunk, { onConflict: "source_id,external_uid" });
      if (error) {
        logDb("bookings upsert failed", error);
        throw new SyncDbError("Couldn't save the synced calendar dates");
      }
    }

    // Remove bookings that are no longer in the feed (or were cancelled).
    const existingIds: Array<{ id: string; external_uid: string | null }> = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await client
        .from("villa_bookings")
        .select("id, external_uid")
        .eq("source_id", source.id)
        .not("external_uid", "is", null)
        .range(from, from + PAGE_SIZE - 1);
      if (error) {
        logDb("existing bookings lookup failed", error);
        throw new SyncDbError("Couldn't reconcile the synced calendar dates");
      }
      const page = (data ?? []) as Array<{
        id: string;
        external_uid: string | null;
      }>;
      existingIds.push(...page);
      if (page.length < PAGE_SIZE) break;
    }

    const staleIds = existingIds
      .filter((row) => row.external_uid && !byUid.has(row.external_uid))
      .map((row) => row.id);

    for (let i = 0; i < staleIds.length; i += DELETE_CHUNK) {
      const chunk = staleIds.slice(i, i + DELETE_CHUNK);
      const { error } = await client
        .from("villa_bookings")
        .delete()
        .in("id", chunk);
      if (error) {
        logDb("stale bookings delete failed", error);
        throw new SyncDbError("Couldn't remove expired calendar dates");
      }
    }

    const { error: statusError } = await client
      .from("villa_ical_sources")
      .update({
        last_synced_at: now,
        last_attempted_at: now,
        last_error: null,
      })
      .eq("id", source.id);
    if (statusError) {
      logDb("source status update failed", statusError);
      throw new SyncDbError("Couldn't update the calendar sync status");
    }

    return {
      sourceId: source.id,
      source: source.source,
      ok: true,
      imported: rows.length,
      removed: staleIds.length,
    };
  } catch (error) {
    const message = safeMessage(error);
    const { error: updateError } = await client
      .from("villa_ical_sources")
      .update({ last_attempted_at: now, last_error: message })
      .eq("id", source.id);
    if (updateError) {
      logDb("source error update failed", updateError);
    }
    return {
      sourceId: source.id,
      source: source.source,
      ok: false,
      error: message,
      imported: 0,
      removed: 0,
    };
  }
}

async function syncSourceList(
  client: SupabaseClient,
  sources: SourceRow[],
  minIntervalMs: number,
): Promise<SyncSummary> {
  const results: SyncSourceResult[] = [];
  for (const source of sources) {
    if (!isStale(source, minIntervalMs)) {
      results.push({
        sourceId: source.id,
        source: source.source,
        ok: true,
        imported: 0,
        removed: 0,
        skipped: true,
      });
      continue;
    }
    results.push(await syncSource(client, source));
  }
  return summarize(results);
}

const SOURCE_COLUMNS =
  "id, villa_id, source, label, url, last_synced_at, last_attempted_at, last_error, created_at";

/**
 * Sync one villa's sources. `force: true` ignores the throttle (Sync now
 * button); otherwise sources attempted within `minIntervalMs` are skipped.
 */
export async function syncVillaSources(
  client: SupabaseClient,
  villaId: string,
  options: { force?: boolean; minIntervalMs?: number } = {},
): Promise<SyncSummary> {
  const { data, error } = await client
    .from("villa_ical_sources")
    .select(SOURCE_COLUMNS)
    .eq("villa_id", villaId)
    .order("created_at", { ascending: true });
  if (error) {
    logDb("sources lookup failed", error);
    throw new SyncDbError("Couldn't load your calendar sources");
  }
  const sources = (data ?? []) as unknown as SourceRow[];
  const minIntervalMs = options.force
    ? 0
    : (options.minIntervalMs ?? DASHBOARD_SYNC_INTERVAL_MS);
  return syncSourceList(client, sources, minIntervalMs);
}

/** Sync every villa's sources that are older than `minIntervalMs` (cron). */
export async function syncAllSources(
  client: SupabaseClient,
  options: { minIntervalMs?: number } = {},
): Promise<SyncSummary> {
  const allSources: SourceRow[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from("villa_ical_sources")
      .select(SOURCE_COLUMNS)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      logDb("all sources lookup failed", error);
      throw new SyncDbError("Couldn't load calendar sources");
    }
    const page = (data ?? []) as unknown as SourceRow[];
    allSources.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return syncSourceList(
    client,
    allSources,
    options.minIntervalMs ?? CRON_SYNC_INTERVAL_MS,
  );
}
