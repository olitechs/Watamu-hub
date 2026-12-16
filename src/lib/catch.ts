/**
 * Catch Board data.
 *
 * Reads live listings from Supabase (`catch_listings_public` view: phone-free,
 * approved, non-expired rows only) when the project is configured, and falls
 * back to the mock data below otherwise — so `npm run dev` works with an
 * empty `.env.local`.
 *
 * The public row shape has no phone. The server looks up seller numbers with
 * the service-role client (`admin.ts`) solely to build the wa.me click-to-chat
 * link per listing; no public view or RPC exposes them.
 *
 * All mock listings are illustrative demo content — seller names, species,
 * prices, quantities and landing sites are marked `// TODO verify` before
 * going live.
 */

import { unstable_cache } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface CatchListing {
  id: string;
  sellerName: string;
  species: string;
  /** KES per kg. */
  pricePerKg: number;
  quantityKg: number;
  landingSite: string;
  /** Public URL of the uploaded photo, or null for the placeholder tile. */
  photoUrl: string | null;
  createdAt: string;
  expiresAt: string;
  /** Hours since the listing was created (computed from `created_at`). */
  ageHours: number;
  /** Hours until the listing drops off the board. */
  hoursLeft: number;
}

export interface CatchListingWithContact extends CatchListing {
  /**
   * Digits-only number with country code, for wa.me click-to-chat only.
   * Null when the service-role key is unavailable or the listing has no phone.
   */
  whatsappNumber: string | null;
}

export type CatchGroupBy = "site" | "species";

export interface CatchGroup<T extends CatchListing = CatchListing> {
  key: string;
  label: string;
  listings: T[];
}

/**
 * Suggested species and landing sites for the form datalist and grouping.
 * TODO verify: confirm the species and landing-site names commonly used in
 * Watamu with local fishermen / market traders before going live.
 */
export const catchSpeciesSuggestions = [
  "Red snapper",
  "Kingfish",
  "Octopus",
  "Prawns",
  "Rabbitfish",
  "Crab",
] as const;

export const catchLandingSiteSuggestions = [
  "Watamu Fish Market",
  "Mida Creek",
  "Uyombo",
] as const;

const HOUR_MS = 3_600_000;

/**
 * Seed listings used only as the fallback when Supabase is not configured.
 * TODO verify: names, species, prices, quantities and landing sites are
 * illustrative placeholders — confirm real market prices before going live.
 * Built relative to "now" so the local preview always shows a fresh board.
 */
const mockCatchSeeds: Array<
  Omit<CatchListingWithContact, "createdAt" | "expiresAt" | "photoUrl" | "whatsappNumber"> & {
    photoUrl?: string | null;
    whatsappNumber?: string;
  }
> = [
  {
    id: "catch-001",
    sellerName: "Ali Bakari",
    species: "Red snapper",
    pricePerKg: 900,
    quantityKg: 12,
    landingSite: "Watamu Fish Market",
    ageHours: 0.75,
    hoursLeft: 23.25,
  },
  {
    id: "catch-002",
    sellerName: "Fatuma Juma",
    species: "Kingfish",
    pricePerKg: 700,
    quantityKg: 8.5,
    landingSite: "Watamu Fish Market",
    ageHours: 1.4,
    hoursLeft: 22.6,
  },
  {
    id: "catch-003",
    sellerName: "Hassan Mwinyi",
    species: "Octopus",
    pricePerKg: 650,
    quantityKg: 5,
    landingSite: "Mida Creek",
    ageHours: 2.2,
    hoursLeft: 21.8,
  },
  {
    id: "catch-004",
    sellerName: "Zainab Ali",
    species: "Prawns",
    pricePerKg: 1200,
    quantityKg: 3.5,
    landingSite: "Mida Creek",
    ageHours: 3.5,
    hoursLeft: 20.5,
  },
  {
    id: "catch-005",
    sellerName: "Salim Said",
    species: "Rabbitfish",
    pricePerKg: 500,
    quantityKg: 15,
    landingSite: "Uyombo",
    ageHours: 5,
    hoursLeft: 19,
  },
  {
    id: "catch-006",
    sellerName: "Mariam Omar",
    species: "Crab",
    pricePerKg: 550,
    quantityKg: 6,
    landingSite: "Watamu Fish Market",
    ageHours: 6.5,
    hoursLeft: 17.5,
  },
];

function buildMockCatches(): CatchListingWithContact[] {
  const now = Date.now();
  return mockCatchSeeds.map((seed) => ({
    ...seed,
    photoUrl: seed.photoUrl ?? null,
    createdAt: new Date(now - seed.ageHours * HOUR_MS).toISOString(),
    expiresAt: new Date(now - seed.ageHours * HOUR_MS + 24 * HOUR_MS).toISOString(),
    whatsappNumber: seed.whatsappNumber ?? "254745043121",
  }));
}

interface CatchRow {
  id: string;
  seller_name: string;
  species: string;
  price_per_kg: number | string;
  quantity_kg: number | string;
  landing_site: string;
  photo_path: string | null;
  created_at: string;
  expires_at: string;
}

function toCatch(row: CatchRow, photoBaseUrl?: string): CatchListing {
  const photoUrl =
    row.photo_path && photoBaseUrl
      ? `${photoBaseUrl.replace(/\/$/, "")}/${row.photo_path.replace(/^\//, "")}`
      : row.photo_path && /^https?:\/\//.test(row.photo_path)
        ? row.photo_path
        : null;
  const created = new Date(row.created_at).getTime();
  const expires = new Date(row.expires_at).getTime();
  const now = Date.now();
  return {
    id: row.id,
    sellerName: row.seller_name,
    species: row.species,
    pricePerKg: Number(row.price_per_kg),
    quantityKg: Number(row.quantity_kg),
    landingSite: row.landing_site,
    photoUrl,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    ageHours: Math.max(0, (now - created) / HOUR_MS),
    hoursLeft: Math.max(0, (expires - now) / HOUR_MS),
  };
}

function photoBaseUrl(
  supabase: NonNullable<ReturnType<typeof getSupabaseServer>>,
): string | undefined {
  // Public URL base for the `catch-photos` bucket, derived from a placeholder
  // path without a network call.
  const { data } = supabase.storage.from("catch-photos").getPublicUrl("x");
  return data.publicUrl.replace(/\/x$/, "");
}

/**
 * Attach seller WhatsApp numbers (server-only) to public rows. The numbers
 * are never part of the public view; they are read with the service-role
 * client and only used to build wa.me links for approved, non-expired rows.
 */
async function attachWhatsAppNumbers(
  rows: CatchListing[],
): Promise<CatchListingWithContact[]> {
  if (rows.length === 0) return [];
  const admin = createAdminClient();
  if (!admin) {
    return rows.map((row) => ({ ...row, whatsappNumber: null }));
  }

  const ids = rows.map((row) => row.id);
  const { data, error } = await admin
    .from("catch_listings")
    .select("id, phone")
    .in("id", ids)
    .eq("status", "approved")
    .gt("expires_at", new Date().toISOString());

  if (error) {
    console.error(
      "[catch] phone lookup failed",
      JSON.stringify({
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      }),
    );
    return rows.map((row) => ({ ...row, whatsappNumber: null }));
  }

  const numbers = new Map<string, string>();
  for (const row of (data ?? []) as Array<{ id: string; phone: string | null }>) {
    const digits = (row.phone ?? "").replace(/\D/g, "");
    if (digits) numbers.set(row.id, digits);
  }
  return rows.map((row) => ({
    ...row,
    whatsappNumber: numbers.get(row.id) ?? null,
  }));
}

async function fetchCatchListingsFromDb(): Promise<CatchListingWithContact[]> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from("catch_listings_public")
        .select("*")
        .gt("expires_at", nowIso)
        .order("created_at", { ascending: false });

      if (!error && data) {
        const base = photoBaseUrl(supabase);
        const now = Date.now();
        const rows = (data as CatchRow[])
          // The view already filters `expires_at > now()`; this is a
          // belt-and-braces check against any cached or stale read.
          .filter((row) => new Date(row.expires_at).getTime() > now)
          .map((row) => toCatch(row, base));
        return await attachWhatsAppNumbers(rows);
      }

      if (error) {
        console.error(
          "[catch] fetch failed",
          JSON.stringify({
            code: error.code,
            message: error.message,
            details: error.details,
            hint: error.hint,
          }),
        );
      }
    } catch (error) {
      console.error(
        "[catch] fetch threw",
        error instanceof Error ? error.message : String(error),
      );
    }
  }
  return buildMockCatches();
}

/**
 * Fetch today's approved, non-expired catch listings. Cached briefly and
 * tagged so new posts and the purge job can revalidate on demand. An empty
 * result from a configured database stays empty (no mock fallback) — an
 * expired board should read as empty, not demo data.
 */
export const fetchCatchListings = unstable_cache(fetchCatchListingsFromDb, ["catch-listings"], {
  revalidate: 60,
  tags: ["catch-listings"],
});

/** Group listings by landing site or species, alphabetically by group label. */
export function groupCatchListings<T extends CatchListing>(
  listings: T[],
  by: CatchGroupBy,
): CatchGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const listing of listings) {
    const label = by === "site" ? listing.landingSite : listing.species;
    const key = label.trim().toLowerCase();
    const existing = groups.get(key);
    if (existing) {
      existing.push(listing);
    } else {
      groups.set(key, [listing]);
    }
  }
  return [...groups.entries()]
    .map(([key, items]) => ({
      key,
      label: by === "site" ? items[0].landingSite : items[0].species,
      listings: [...items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Human freshness label derived from the listing's `created_at` age. */
export function freshnessLabel(ageHours: number): string {
  if (ageHours < 1 / 60) return "just now";
  if (ageHours < 1) {
    const minutes = Math.max(1, Math.round(ageHours * 60));
    return `${minutes} min ago`;
  }
  const hours = Math.floor(ageHours);
  if (hours === 1) return "1 hr ago";
  return `${hours} hrs ago`;
}

/** True while a listing is still in its first few hours (for badge tone). */
export function isVeryFresh(ageHours: number): boolean {
  return ageHours < 3;
}

/** Rounded "expires in" label for the 24-hour window. */
export function expiresLabel(hoursLeft: number): string {
  if (hoursLeft < 1) return "expires in under 1 hr";
  const hours = Math.max(1, Math.round(hoursLeft));
  return `expires in ${hours} hr${hours === 1 ? "" : "s"}`;
}

/** Format whole shillings with thousands separators, e.g. KES 1,200. */
export function formatKes(amount: number): string {
  const rounded = Math.round(amount);
  return `KES ${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** Format a weight, trimming unnecessary decimals. */
export function formatKg(quantity: number): string {
  const rounded = Math.round(quantity * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1).replace(/\.0$/, "")} kg`;
}
