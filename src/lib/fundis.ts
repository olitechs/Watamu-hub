/**
 * Fundi Finder data.
 *
 * Reads approved profiles from Supabase (`fundis_public` view: no phone,
 * approved rows only) when configured and falls back to the seeded mock data
 * below otherwise — so `npm run dev` works with an empty `.env.local`.
 *
 * Phone numbers are not part of the public `Fundi` shape. The profile page
 * reads `phone` server-side with the service-role client (`admin.ts`) solely
 * to build the prefilled click-to-chat link; no public view or RPC exposes it.
 *
 * All mock profiles are illustrative demo content — names, bios and scores
 * are fictional and marked `// TODO verify` where they touch real-world
 * vendors before going live.
 */

import { unstable_cache } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";

export interface Fundi {
  id: string;
  slug: string;
  name: string;
  trade: string;
  areas: string[];
  languages: string[];
  bio: string;
  /** Public URL of the uploaded photo, or null for an initials avatar. */
  photoUrl: string | null;
  /** Cached "showed up" score (sum of votes; can be negative). */
  score: number;
}

export interface FundiWithContact extends Fundi {
  /**
   * Digits-only number with country code, for wa.me click-to-chat only.
   * Null when the service-role key is unavailable or the record has no phone.
   */
  whatsappNumber: string | null;
}

/** Suggested trades shown in the join form datalist and filters. */
export const fundiTrades = [
  "Plumber",
  "Electrician",
  "Cleaner",
  "Carpenter",
  "Mason",
  "Painter",
  "Gardener",
  "Pool technician",
] as const;

/**
 * Seed data used only as the fallback when Supabase is not configured.
 * TODO verify: confirm every fundi profile before using them as real
 * recommendations. Names are fictional demo entries.
 */
export const mockFundis: FundiWithContact[] = [
  {
    id: "fundi-001",
    slug: "juma-kaingu-plumber",
    name: "Juma Kaingu",
    trade: "Plumber",
    areas: ["Watamu town", "Turtle Bay", "Jacaranda"],
    languages: ["English", "Kiswahili"],
    bio: "Fixes burst pipes, blocked drains, pumps and tank fittings across Watamu. Brings his own tools and walks you through what went wrong before he leaves.",
    photoUrl: null,
    score: 8,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-002",
    slug: "grace-wanjiru-electrician",
    name: "Grace Wanjiru",
    trade: "Electrician",
    areas: ["Watamu Beach", "Blue Lagoon", "Watamu town"],
    languages: ["English", "Kiswahili"],
    bio: "Certified electrician for villa rewiring, sockets, lighting, solar inverters and generator changeovers. Clean, tidy work and clear quotes before starting.",
    photoUrl: null,
    score: 6,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-003",
    slug: "mary-muthoni-cleaner",
    name: "Mary Muthoni",
    trade: "Cleaner",
    areas: ["Watamu Beach", "Turtle Bay", "Blue Lagoon", "Local Ocean"],
    languages: ["Kiswahili", "English"],
    bio: "Reliable villa and holiday-home cleaning — deep cleans between guests, linen changes, poolside tidying and regular weekly upkeep. Brings a small team for big houses.",
    photoUrl: null,
    score: 7,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-004",
    slug: "said-omar-mason",
    name: "Said Omar",
    trade: "Mason",
    areas: ["Mida Creek", "Araha", "Watamu town"],
    languages: ["Kiswahili", "English"],
    bio: "Builds boundary walls, repairs plaster, lays paving and handles small concrete jobs. Used to working on sandy coastal plots and matching coral-stone finishes.",
    photoUrl: null,
    score: 4,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-005",
    slug: "peter-mwangi-carpenter",
    name: "Peter Mwangi",
    trade: "Carpenter",
    areas: ["Watamu town", "Jacaranda", "Turtle Bay"],
    languages: ["English", "Kiswahili"],
    bio: "Repairs doors, windows, roofs and built-in furniture, and makes custom beds and shelving in hardwood or mahogany. Small repairs or full fits-outs welcome.",
    photoUrl: null,
    score: 3,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-006",
    slug: "amina-hassan-painter",
    name: "Amina Hassan",
    trade: "Painter",
    areas: ["Turtle Bay", "Watamu Beach", "Blue Lagoon"],
    languages: ["Kiswahili", "English"],
    bio: "Interior and exterior painting for villas and apartments — prep, filling and two coats done properly. Advises on colours that hold up in coastal salt air.",
    photoUrl: null,
    score: 2,
    whatsappNumber: "254745043121",
  },
  {
    id: "fundi-007",
    slug: "daniel-kiprop-gardener",
    name: "Daniel Kiprop",
    trade: "Gardener",
    areas: ["Mida Creek", "Local Ocean", "Watamu Beach"],
    languages: ["Kiswahili", "English"],
    bio: "Keeps gardens looking sharp: mowing, palm trimming, hedging, irrigation checks and seasonal planting. Knows which plants thrive on the sandy Watamu soil.",
    photoUrl: null,
    score: 5,
    whatsappNumber: "254745043121",
  },
];

interface FundiRow {
  id: string;
  slug: string;
  name: string;
  trade: string;
  areas: string[] | null;
  languages: string[] | null;
  bio: string;
  photo_path: string | null;
  score: number | null;
}

function toFundi(row: FundiRow, photoBaseUrl?: string): Fundi {
  const photoUrl =
    row.photo_path && photoBaseUrl
      ? `${photoBaseUrl.replace(/\/$/, "")}/${row.photo_path.replace(/^\//, "")}`
      : row.photo_path && /^https?:\/\//.test(row.photo_path)
        ? row.photo_path
        : null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    trade: row.trade,
    areas: row.areas ?? [],
    languages: row.languages ?? [],
    bio: row.bio,
    photoUrl,
    score: row.score ?? 0,
  };
}

/** Public shape without the server-only contact field. */
export function toPublicFundi(fundi: FundiWithContact): Fundi {
  const { whatsappNumber: _whatsappNumber, ...publicFundi } = fundi;
  void _whatsappNumber;
  return publicFundi;
}

function photoBaseUrl(supabase: NonNullable<ReturnType<typeof getSupabaseServer>>): string | undefined {
  // Public URL base for the `fundi-photos` bucket, derived from a placeholder
  // path without a network call.
  const { data } = supabase.storage.from("fundi-photos").getPublicUrl("x");
  return data.publicUrl.replace(/\/x$/, "");
}

async function fetchFundisFromDb(): Promise<Fundi[]> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("fundis_public")
        .select("*")
        .order("score", { ascending: false });
      if (!error && data && data.length > 0) {
        const base = photoBaseUrl(supabase);
        return (data as FundiRow[]).map((row) => toFundi(row, base));
      }
    } catch {
      // fall through to the mock fallback below
    }
  }
  return mockFundis.map(toPublicFundi);
}

/**
 * Fetch approved fundis from Supabase, falling back to mock data.
 * Cached briefly (votes move the score) and tagged for on-demand revalidation.
 */
export const fetchFundis = unstable_cache(fetchFundisFromDb, ["fundis"], {
  revalidate: 120,
  tags: ["fundis"],
});

async function fetchFundiBySlugFromDb(
  slug: string,
): Promise<FundiWithContact | undefined> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("fundis_public")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (!error && data) {
        const row = data as FundiRow;
        const base = photoBaseUrl(supabase);
        // `phone` is never in the public view — read it server-side with the
        // service-role client only to build the wa.me click-to-chat link.
        let whatsappNumber: string | null = null;
        const admin = createAdminClient();
        if (admin) {
          const { data: contact } = await admin
            .from("fundis")
            .select("phone")
            .eq("slug", slug)
            .eq("status", "approved")
            .maybeSingle();
          const phone = (contact as { phone?: string | null } | null)?.phone;
          if (phone) whatsappNumber = phone.replace(/\D/g, "") || null;
        }
        return {
          ...toFundi(row, base),
          whatsappNumber,
        };
      }
    } catch {
      // fall through to the mock fallback below
    }
  }
  return mockFundis.find((f) => f.slug === slug);
}

/**
 * Fetch one approved fundi by slug, including the server-only WhatsApp number
 * used to build the click-to-chat link. Falls back to mock data when
 * Supabase is not configured.
 */
export const fetchFundiBySlug = unstable_cache(
  fetchFundiBySlugFromDb,
  ["fundi"],
  { revalidate: 120, tags: ["fundis"] },
);

/** Server-side directory filter driven by ?trade=&area=. */
export function filterFundis(
  list: Fundi[],
  params: { trade?: string; area?: string },
): Fundi[] {
  return list.filter((f) => {
    if (params.trade && f.trade.toLowerCase() !== params.trade.toLowerCase()) {
      return false;
    }
    if (
      params.area &&
      !f.areas.some((a) => a.toLowerCase() === params.area!.toLowerCase())
    ) {
      return false;
    }
    return true;
  });
}

/** Unique trade options present in the given list (keeps the UI in sync with DB). */
export function fundiTradeOptions(list: Fundi[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const f of list) {
    if (!seen.has(f.trade)) {
      seen.add(f.trade);
      out.push(f.trade);
    }
  }
  return out.sort((a, b) => a.localeCompare(b));
}

/** Unique area options present in the given list. */
export function fundiAreaOptions(list: Fundi[]): string[] {
  const seen = new Set<string>();
  for (const f of list) {
    for (const a of f.areas) seen.add(a);
  }
  return [...seen].sort((a, b) => a.localeCompare(b));
}

/** Initials used for the monogram avatar when no photo is uploaded. */
export function fundiInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
