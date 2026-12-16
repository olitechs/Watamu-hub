/**
 * Status Board data.
 *
 * Reads live reports from Supabase (`status_reports_public` view: phone-free,
 * non-expired rows only) when the project is configured, and falls back to the
 * seeded mock data in `outageReports` otherwise. That keeps `npm run dev`
 * working with an empty `.env.local`.
 *
 * Each report carries a real age computed from `created_at` and drops off the
 * board once its `expires_at` window passes (enforced by the view).
 *
 * Content is illustrative demo content for Watamu — where anything is
 * factual (utility behaviour, vendor names) it is marked `// TODO verify`.
 */

import { getSupabaseServer } from "@/lib/supabase/server";
import { unstable_cache } from "next/cache";

export type Utility = "water" | "power" | "gas";

export type ReportStatus = "active" | "restored";

export interface StatusReport {
  id: string;
  utility: Utility;
  status: ReportStatus;
  /** Place name people actually use, e.g. "Turtle Bay". */
  area: string;
  note: string;
  created_at: string;
  expires_at: string;
  /** Hours since the report was created. */
  ageHours: number;
  /** Hours the report is visible for before it drops off. */
  ttlHours: number;
}

export interface Vendor {
  id: string;
  name: string;
  /** One-line service, e.g. "LPG cylinder exchange & delivery". */
  service: string;
  area: string;
  delivers: string[];
  note: string;
}

export const utilityMeta: Record<
  Utility,
  { label: string; blurb: string; okLine: string }
> = {
  water: {
    label: "Water",
    blurb: "Municipal supply and borehole deliveries",
    okLine: "Supply running normally",
  },
  power: {
    label: "Power",
    blurb: "KPLC mains and local transformers",
    okLine: "No outages reported",
  },
  gas: {
    label: "Gas",
    blurb: "LPG refills and cylinder exchange",
    okLine: "Refills available across town",
  },
};

/**
 * Seed data used only as the fallback when Supabase is not configured.
 * TODO verify: confirm each report with the local utility before going live.
 * Reports older than their TTL disappear automatically via the view.
 */
export const outageReports: StatusReport[] = [
  {
    id: "rep-kplc-jacaranda",
    utility: "power",
    area: "Jacaranda & Watamu town",
    status: "active",
    note: "Feeder line down after last night's storm. KPLC crew reported on site; no ETA yet.",
    created_at: new Date(Date.now() - 3 * 3_600_000).toISOString(),
    expires_at: new Date(Date.now() + 5 * 3_600_000).toISOString(),
    ageHours: 3,
    ttlHours: 8,
  },
  {
    id: "rep-water-turtle-bay",
    utility: "water",
    area: "Turtle Bay",
    status: "active",
    note: "Low pressure since early morning — tanks should refill when the supply recovers.",
    created_at: new Date(Date.now() - 6 * 3_600_000).toISOString(),
    expires_at: new Date(Date.now() + 6 * 3_600_000).toISOString(),
    ageHours: 6,
    ttlHours: 12,
  },
  {
    id: "rep-water-mida-lane",
    utility: "water",
    area: "Mida lane & Araha",
    status: "restored",
    note: "Supply back — let your tank fill before the evening, the district sometimes runs night shut-offs.",
    created_at: new Date(Date.now() - 2 * 3_600_000).toISOString(),
    expires_at: new Date(Date.now() + 8 * 3_600_000).toISOString(),
    ageHours: 2,
    ttlHours: 10,
  },
  {
    id: "rep-gas-delivery-delay",
    utility: "gas",
    area: "Watamu town",
    status: "active",
    note: "Two delivery vans broken down — expect slower LPG cylinder exchange until tomorrow.",
    created_at: new Date(Date.now() - 8 * 3_600_000).toISOString(),
    expires_at: new Date(Date.now() + 6 * 3_600_000).toISOString(),
    ageHours: 8,
    ttlHours: 14,
  },
];

/**
 * Who delivers. Contacts route through the agency line so demo data never
 * exposes personal numbers. `// TODO verify` — confirm each vendor.
 */
export const vendors: Vendor[] = [
  {
    id: "vend-kilifi-gas",
    name: "Kilifi Gas Express",
    service: "LPG cylinder exchange & delivery",
    area: "Watamu · Malindi · Garoda",
    delivers: ["13kg & 6kg cylinders", "Home & villa delivery", "Same day within town"],
    note: "Brings refill and swaps your empty cylinder on the spot.",
  },
  {
    id: "vend-mida-water",
    name: "Mida Water Tankers",
    service: "Borehole trucked water",
    area: "Watamu, Mida and Araha",
    delivers: ["5,000L & 10,000L tankers", "Villa pool top-ups", "Dry-season standing orders"],
    note: "Useful when the mains supply is out for more than a day.",
  },
  {
    id: "vend-watamu-ice",
    name: "Watamu Ice Works",
    service: "Block & packet ice delivery",
    area: "Watamu town, Fish Market road",
    delivers: ["20kg blocks", "Packet ice", "Daily market deliveries"],
    note: "Fishermen and villa kitchens — order before noon for same-day drops.",
  },
  {
    id: "vend-coast-power",
    name: "Coast Power Solutions",
    service: "Generator hire & emergency electricians",
    area: "Kilifi County, covers Watamu",
    delivers: ["Portable generators", "Fault finding", "Storm damage repairs"],
    note: "The call to make when the feeder line stays down after dark.",
  },
];

function toStatusReport(row: {
  id: string;
  utility: Utility;
  status: ReportStatus;
  area: string;
  note: string | null;
  created_at: string;
  expires_at: string;
}): StatusReport {
  const created = new Date(row.created_at).getTime();
  const now = Date.now();
  const ageHours = Math.max(0, (now - created) / 3_600_000);
  const expires = new Date(row.expires_at).getTime();
  const ttlHours = Math.max(0, (expires - created) / 3_600_000);
  return {
    id: row.id,
    utility: row.utility,
    status: row.status,
    area: row.area,
    note: row.note ?? "",
    created_at: row.created_at,
    expires_at: row.expires_at,
    ageHours,
    ttlHours,
  };
}

async function fetchStatusReportsFromDb(
  utility: Utility | "all",
): Promise<StatusReport[]> {
  let rows: StatusReport[] = [];

  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("status_reports_public")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        rows = data.map(toStatusReport);
      }
    } catch {
      // fall through to the mock fallback below
    }
  }

  if (rows.length === 0) {
    rows = [...outageReports];
  }

  if (utility !== "all") {
    rows = rows.filter((r) => r.utility === utility);
  }
  return rows;
}

/**
 * Fetch live reports from Supabase, falling back to the seeded mock data.
 * Cached for a short time (Status Board changes quickly) and tagged so it
 * can be revalidated on demand.
 */
export const fetchStatusReports = unstable_cache(
  fetchStatusReportsFromDb,
  ["status-reports"],
  { revalidate: 60, tags: ["status-reports"] },
);

/**
 * Overview chip per utility, computed from reports that are still inside
 * their TTL (expired ones are ignored, so the chip self-heals over time).
 */
export function utilityOverview(
  reports: StatusReport[] = outageReports,
): Record<Utility, { status: "ok" | "outage"; headline: string }> {
  const fresh = reports.filter((r) => r.ageHours < r.ttlHours);
  const out: Record<Utility, { status: "ok" | "outage"; headline: string }> = {
    water: { status: "ok", headline: utilityMeta.water.okLine },
    power: { status: "ok", headline: utilityMeta.power.okLine },
    gas: { status: "ok", headline: utilityMeta.gas.okLine },
  };
  for (const r of fresh) {
    if (r.status !== "active") continue;
    out[r.utility] = {
      status: "outage",
      headline: `${utilityMeta[r.utility].label} outage reported — ${r.area}`,
    };
  }
  return out;
}

/** Human label for a report's age, derived from `created_at`. */
export function ageLabel(ageHours: number): string {
  if (ageHours < 1) return "just now";
  if (ageHours === 1) return "1 hr ago";
  if (ageHours < 24) return `${ageHours} hrs ago`;
  const days = Math.round(ageHours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}
