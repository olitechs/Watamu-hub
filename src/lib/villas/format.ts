export type BadgeTone = "green" | "coral" | "sun" | "lagoon" | "muted";

export interface SourceMeta {
  label: string;
  badge: BadgeTone;
  /** Background class for the calendar legend dot. */
  dot: string;
  /** Background class for a booking bar inside a calendar day. */
  bar: string;
  text: string;
}

/**
 * Colours per booking source. Classes are full static strings so Tailwind's
 * scanner picks them up from this file.
 */
export const SOURCE_META: Record<string, SourceMeta> = {
  airbnb: {
    label: "Airbnb",
    badge: "coral",
    dot: "bg-coral",
    bar: "bg-coral/85",
    text: "text-coral",
  },
  booking: {
    label: "Booking.com",
    badge: "lagoon",
    dot: "bg-lagoon",
    bar: "bg-lagoon/85",
    text: "text-lagoon",
  },
  other: {
    label: "Other iCal",
    badge: "sun",
    dot: "bg-sun",
    bar: "bg-sun",
    text: "text-night",
  },
  manual: {
    label: "Manual",
    badge: "green",
    dot: "bg-mangrove",
    bar: "bg-mangrove/85",
    text: "text-mangrove",
  },
};

const FALLBACK_META: SourceMeta = {
  label: "Other",
  badge: "muted",
  dot: "bg-night/30",
  bar: "bg-night/30",
  text: "text-night/70",
};

export function sourceMeta(source: string): SourceMeta {
  return SOURCE_META[source] ?? FALLBACK_META;
}

export function sourceLabel(source: string, label?: string | null): string {
  if (label && label.trim()) return label.trim();
  return sourceMeta(source).label;
}

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const MONTH_FMT = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function ymdParts(ymd: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function formatDate(ymd: string): string {
  const parts = ymdParts(ymd);
  if (!parts) return ymd;
  return DATE_FMT.format(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])));
}

/** Display a half-open booking range as check-in – check-out. */
export function formatDateRange(start: string, end: string): string {
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function formatMonthLabel(year: number, month: number): string {
  return MONTH_FMT.format(new Date(Date.UTC(year, month - 1, 1)));
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "Never";
  const diff = Date.now() - ms;
  if (diff < 60_000) return "Just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso.slice(0, 10));
}

/**
 * Show only scheme-less host + path for stored iCal URLs. The query string
 * usually carries the private Airbnb/Booking token, so it is hidden even in
 * the owner dashboard.
 */
export function displaySourceUrl(raw: string): string {
  try {
    const url = new URL(raw);
    const text = `${url.hostname}${url.pathname}`;
    return text.length > 48 ? `${text.slice(0, 45)}…` : text;
  } catch {
    return raw.slice(0, 48);
  }
}
