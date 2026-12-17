/**
 * Dependency-light iCalendar (RFC 5545) parser + generator for Villa Sync.
 *
 * Scope is deliberately the subset booking channels actually export:
 *  - VEVENT components with UID, DTSTART, DTEND, SUMMARY, STATUS.
 *  - All-day events (`DTSTART;VALUE=DATE:20260112`, DTEND exclusive).
 *  - Timed events with UTC (`...Z`), `TZID=...`, or floating local time.
 *  - Cancelled events (`STATUS:CANCELLED`) — parsed and flagged so the sync
 *    can delete the matching booking instead of keeping a stale block.
 *  - Duplicate UIDs inside one feed (updated/overridden events): the last
 *    VEVENT for a UID wins, mirroring how calendar clients apply updates.
 *
 * Date normalisation: every event becomes half-open date range
 * [startDate, endDate) in `YYYY-MM-DD`, where `endDate` is the check-out day.
 * Timed events are converted to the property's local calendar date in
 * `Africa/Nairobi` (Watamu); all-day dates are kept as written. There is no
 * VTIMEZONE/RRULE recurrence expansion — booking feeds do not use it.
 *
 * The module is pure TypeScript (no Node/DOM APIs) so it runs in server code
 * and can be unit-tested directly with `node --experimental-strip-types`.
 */

export const DEFAULT_VILLA_TIME_ZONE = "Africa/Nairobi";

export interface IcalEvent {
  /** Stable iCal UID (or a deterministic fallback when the feed omits UID). */
  uid: string;
  /** First night, `YYYY-MM-DD` inclusive. */
  startDate: string;
  /** Check-out day, `YYYY-MM-DD` exclusive. Always > startDate. */
  endDate: string;
  summary: string;
  cancelled: boolean;
  status: string;
}

export interface IcalExportEvent {
  uid: string;
  /** `YYYY-MM-DD` inclusive. */
  startDate: string;
  /** `YYYY-MM-DD` exclusive. */
  endDate: string;
}

interface RawProp {
  name: string;
  params: Record<string, string>;
  value: string;
}

// ---------------------------------------------------------------------------
// Date helpers (shared by the dashboard and sync code)
// ---------------------------------------------------------------------------

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ICAL_DATE_RE = /^(\d{4})(\d{2})(\d{2})$/;
const ICAL_DATETIME_RE =
  /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/;

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

function validDateParts(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return false;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

/** True when `value` is a real calendar date in `YYYY-MM-DD` form. */
export function isYmd(value: string): boolean {
  const match = YMD_RE.exec(value);
  if (!match) return false;
  return validDateParts(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** Add (or subtract) whole days from a `YYYY-MM-DD` string. */
export function addDays(ymd: string, days: number): string {
  const match = YMD_RE.exec(ymd);
  if (!match) throw new Error(`Invalid date: ${ymd}`);
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  );
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Whole days from `start` to `end` (positive when `end` is later). */
export function daysBetween(start: string, end: string): number {
  const a = YMD_RE.exec(start);
  const b = YMD_RE.exec(end);
  if (!a || !b) throw new Error("Invalid date range");
  const startMs = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
  const endMs = Date.UTC(Number(b[1]), Number(b[2]) - 1, Number(b[3]));
  return Math.round((endMs - startMs) / 86_400_000);
}

/** Every date in the half-open range [start, end). */
export function eachDate(start: string, end: string): string[] {
  const out: string[] = [];
  const total = daysBetween(start, end);
  for (let i = 0; i < total; i += 1) out.push(addDays(start, i));
  return out;
}

/** Today's calendar date in a timezone (default Watamu). */
export function todayInTimeZone(timeZone = DEFAULT_VILLA_TIME_ZONE): string {
  return ymdInTimeZone(new Date(), timeZone);
}

function ymdInTimeZone(date: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  return `${pad(get("year"), 4)}-${pad(get("month"))}-${pad(get("day"))}`;
}

// ---------------------------------------------------------------------------
// Line unfolding + property parsing
// ---------------------------------------------------------------------------

function unfoldLines(input: string): string[] {
  const text = input.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines: string[] = [];
  for (const raw of text.split("\n")) {
    if ((raw.startsWith(" ") || raw.startsWith("\t")) && lines.length > 0) {
      lines[lines.length - 1] += raw.slice(1);
    } else {
      lines.push(raw);
    }
  }
  return lines;
}

function findUnquotedColon(line: string): number {
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === ":" && !quoted) return i;
  }
  return -1;
}

function splitUnquoted(input: string, separator: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '"') {
      quoted = !quoted;
      current += ch;
    } else if (ch === separator && !quoted) {
      out.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current);
  return out;
}

function unquote(value: string): string {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1);
  }
  return value;
}

function parsePropertyLine(line: string): RawProp | null {
  const colon = findUnquotedColon(line);
  if (colon < 0) return null;
  const left = line.slice(0, colon);
  const value = line.slice(colon + 1);
  const parts = splitUnquoted(left, ";");
  const name = (parts[0] ?? "").trim().toUpperCase();
  if (!name) return null;
  const params: Record<string, string> = {};
  for (const part of parts.slice(1)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq).trim().toUpperCase();
    if (key) params[key] = unquote(part.slice(eq + 1).trim());
  }
  return { name, params, value };
}

function unescapeText(value: string): string {
  return value
    .replace(/\\[nN]/g, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

// ---------------------------------------------------------------------------
// Timezone-aware date parsing
// ---------------------------------------------------------------------------

const timeZoneCache = new Map<string, Intl.DateTimeFormat | null>();

function getDateTimeFormatter(timeZone: string): Intl.DateTimeFormat | null {
  if (timeZoneCache.has(timeZone)) return timeZoneCache.get(timeZone) ?? null;
  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    timeZoneCache.set(timeZone, formatter);
    return formatter;
  } catch {
    timeZoneCache.set(timeZone, null);
    return null;
  }
}

function normalizeTimeZone(tzid: string): string | null {
  const raw = tzid.trim();
  if (!raw) return null;
  const candidates = [raw];
  const slashParts = raw.split("/").filter(Boolean);
  if (slashParts.length >= 2) candidates.push(slashParts.slice(-2).join("/"));
  if (slashParts.length >= 3) candidates.push(slashParts.slice(-3).join("/"));
  for (const candidate of candidates) {
    if (getDateTimeFormatter(candidate)) return candidate;
  }
  return null;
}

function partsInTimeZone(date: Date, timeZone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const formatter = getDateTimeFormatter(timeZone);
  if (!formatter) {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
    };
  }
  const map: Record<string, string> = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function timeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = partsInTimeZone(new Date(utcMs), timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - utcMs;
}

/** Convert a wall-clock time in `timeZone` to the matching UTC instant. */
function zonedWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date | null {
  if (!getDateTimeFormatter(timeZone)) return null;
  const guess = Date.UTC(year, month - 1, day, hour, minute, second);
  const offset = timeZoneOffsetMs(guess, timeZone);
  let utc = guess - offset;
  const adjusted = timeZoneOffsetMs(utc, timeZone);
  if (adjusted !== offset) utc = guess - adjusted;
  return new Date(utc);
}

interface ParsedIcalDate {
  date: string;
  dateOnly: boolean;
}

function parseIcalDateValue(prop: RawProp): ParsedIcalDate | null {
  const value = prop.value.trim();
  const paramValueType = prop.params.VALUE?.toUpperCase();
  const dateMatch = ICAL_DATE_RE.exec(value);
  const wantedDateOnly = paramValueType === "DATE" || (dateMatch && !value.includes("T"));

  if (wantedDateOnly) {
    if (!dateMatch) return null;
    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    if (!validDateParts(year, month, day)) return null;
    return {
      date: `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
      dateOnly: true,
    };
  }

  const match = ICAL_DATETIME_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;
  if (
    !validDateParts(year, month, day) ||
    hour > 23 ||
    minute > 59 ||
    second > 60
  ) {
    return null;
  }
  const safeSecond = Math.min(second, 59);

  // Floating local time: already in the property's timezone.
  if (!match[7] && !prop.params.TZID) {
    return {
      date: `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
      dateOnly: false,
    };
  }

  let instant: Date | null = null;
  if (match[7]) {
    instant = new Date(Date.UTC(year, month - 1, day, hour, minute, safeSecond));
  } else {
    const timeZone = normalizeTimeZone(prop.params.TZID ?? "");
    instant = timeZone
      ? zonedWallTimeToUtc(
          year,
          month,
          day,
          hour,
          minute,
          safeSecond,
          timeZone,
        )
      : null;
  }

  if (!instant) {
    // Unknown TZID — fall back to the written calendar date.
    return {
      date: `${pad(year, 4)}-${pad(month)}-${pad(day)}`,
      dateOnly: false,
    };
  }

  return {
    date: ymdInTimeZone(instant, DEFAULT_VILLA_TIME_ZONE),
    dateOnly: false,
  };
}

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

function buildEvent(props: RawProp[]): IcalEvent | null {
  let uid = "";
  let dtstart: RawProp | undefined;
  let dtend: RawProp | undefined;
  let summary = "";
  let status = "";

  for (const prop of props) {
    switch (prop.name) {
      case "UID":
        uid = unescapeText(prop.value.trim());
        break;
      case "DTSTART":
        dtstart = prop;
        break;
      case "DTEND":
        dtend = prop;
        break;
      case "SUMMARY":
        summary = unescapeText(prop.value).replace(/\s+/g, " ").trim();
        break;
      case "STATUS":
        status = prop.value.trim();
        break;
      default:
        break;
    }
  }

  if (!dtstart) return null;
  const start = parseIcalDateValue(dtstart);
  if (!start) return null;

  let endDate: string;
  if (dtend) {
    const end = parseIcalDateValue(dtend);
    if (!end) return null;
    endDate = end.date;
  } else if (start.dateOnly) {
    endDate = addDays(start.date, 1);
  } else {
    // A timed event without DTEND covers the rest of that day at minimum.
    endDate = addDays(start.date, 1);
  }

  // Timed events that start and end on the same day still block that night.
  if (endDate <= start.date) endDate = addDays(start.date, 1);

  const cancelled = status.toUpperCase() === "CANCELLED";
  const stableUid = uid || `${start.date}|${endDate}|${summary}`;

  return {
    uid: stableUid,
    startDate: start.date,
    endDate,
    summary,
    cancelled,
    status: status.toUpperCase(),
  };
}

/**
 * Parse an iCalendar feed into de-duplicated events (sorted by start date).
 * Duplicate UIDs keep the last VEVENT; cancelled events are included with
 * `cancelled: true` so callers can remove matching bookings.
 */
export function parseIcal(input: string): IcalEvent[] {
  if (!/BEGIN:VCALENDAR/i.test(input)) {
    throw new Error("Not an iCalendar feed");
  }
  const lines = unfoldLines(input);
  const events = new Map<string, IcalEvent>();
  let current: RawProp[] | null = null;
  let nested = 0;

  for (const rawLine of lines) {
    if (!rawLine) continue;
    const prop = parsePropertyLine(rawLine);
    if (!prop) continue;
    const upperValue = prop.value.trim().toUpperCase();

    if (prop.name === "BEGIN" && upperValue === "VEVENT") {
      current = [];
      nested = 0;
      continue;
    }
    if (prop.name === "END" && upperValue === "VEVENT" && current) {
      const event = buildEvent(current);
      if (event) events.set(event.uid, event);
      current = null;
      nested = 0;
      continue;
    }
    if (!current) continue;

    // Ignore sub-components inside VEVENT such as VALARM.
    if (prop.name === "BEGIN") {
      nested += 1;
      continue;
    }
    if (prop.name === "END" && nested > 0) {
      nested -= 1;
      continue;
    }
    if (nested > 0) continue;

    current.push(prop);
  }

  return Array.from(events.values()).sort(
    (a, b) =>
      a.startDate.localeCompare(b.startDate) ||
      a.endDate.localeCompare(b.endDate) ||
      a.uid.localeCompare(b.uid),
  );
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

function formatUtcStamp(date: Date): string {
  return (
    `${pad(date.getUTCFullYear(), 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/** RFC 5545 line folding at 75 octets (never splits a UTF-8 character). */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const chunks: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    // Continuation lines begin with a space, which counts toward 75 octets.
    const limit = chunks.length === 0 ? 75 : 74;
    if (currentBytes + bytes > limit) {
      chunks.push(current);
      current = ch;
      currentBytes = bytes;
    } else {
      current += ch;
      currentBytes += bytes;
    }
  }
  if (current) chunks.push(current);
  return chunks.map((chunk, index) => (index === 0 ? chunk : ` ${chunk}`)).join(
    "\r\n",
  );
}

/**
 * Generate a merged availability calendar. Only dates leave the server:
 * every VEVENT is an all-day "Unavailable" block with no guest name, source,
 * price or booking id, so the owner can safely subscribe Airbnb/Booking.com
 * to the URL.
 */
export function generateIcal(
  events: IcalExportEvent[],
  options: { calendarName?: string; now?: Date } = {},
): string {
  const now = options.now ?? new Date();
  const dtstamp = formatUtcStamp(now);
  const calendarName = options.calendarName ?? "Villa availability";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Watamu Hub//Villa Sync//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(calendarName)}`,
    "X-WR-CALDESC:Unavailable dates synced by Watamu Hub Villa Sync",
    `X-WR-TIMEZONE:${DEFAULT_VILLA_TIME_ZONE}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
  ];

  const seen = new Set<string>();
  for (const event of events) {
    if (!isYmd(event.startDate) || !isYmd(event.endDate)) continue;
    if (event.endDate <= event.startDate) continue;
    const uid = event.uid.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 80) || "block";
    if (seen.has(uid)) continue;
    seen.add(uid);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}@watamuhub`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${event.startDate.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${event.endDate.replace(/-/g, "")}`,
      "SUMMARY:Unavailable",
      "STATUS:CONFIRMED",
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
