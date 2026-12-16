/**
 * Typed mock data for the /properties agent profiles.
 *
 * These are FICTIONAL demo agents (not real people) with placeholder
 * monogram avatars — no photos of real individuals are used. Replace with
 * real team data (or a Supabase `agents` table) before going live.
 */

import { getSupabaseServer } from "@/lib/supabase/server";
import { unstable_cache } from "next/cache";

export interface Agent {
  id: string;
  name: string;
  /** Two-letter monogram used for the generated avatar. */
  initials: string;
  role: string;
  languages: string[];
  /** Watamu areas this agent covers. */
  areas: string[];
  /** Short one-liner shown under the role. */
  blurb: string;
  /** Digits-only number with country code for wa.me links. */
  whatsappNumber: string;
}

interface AgentRow {
  id: string;
  name: string;
  initials: string;
  role: string;
  languages: string[];
  areas: string[];
  blurb: string | null;
  whatsapp_number: string;
  is_active: boolean;
}

function toAgent(row: AgentRow): Agent {
  return {
    id: row.id,
    name: row.name,
    initials: row.initials,
    role: row.role,
    languages: row.languages ?? [],
    areas: row.areas ?? [],
    blurb: row.blurb ?? "",
    whatsappNumber: row.whatsapp_number,
  };
}

async function fetchAgentsFromDb(): Promise<Agent[]> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .order("created_at", { ascending: true });
      if (!error && data) return data.map(toAgent);
    } catch {
      // fall through to the mock fallback below
    }
  }
  return [...agents];
}

/**
 * Fetch agents from Supabase (active only via RLS), falling back to the
 * seeded mock data when Supabase is not configured.
 * Cached longer (agents change rarely) and tagged for revalidation.
 */
export const fetchAgents = unstable_cache(
  fetchAgentsFromDb,
  ["agents"],
  { revalidate: 300, tags: ["agents"] },
);

async function getAgentFromDb(id: string): Promise<Agent | undefined> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("agents")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!error && data) return toAgent(data);
    } catch {
      // fall through to the mock fallback below
    }
  }
  return agents.find((a) => a.id === id);
}

/**
 * Fetch a single agent by id from Supabase, falling back to the mock data.
 */
export const getAgent = unstable_cache(
  getAgentFromDb,
  ["agent"],
  { revalidate: 300, tags: ["agents"] },
);

export const agents: Agent[] = [
  {
    id: "agent-001",
    name: "Asha M.",
    initials: "AM",
    role: "Beachfront specialist",
    languages: ["English", "Kiswahili", "German"],
    areas: ["Watamu Beach", "Turtle Bay"],
    blurb: "Sells the sand-line villas — knows every tide table and title deed on the beach strip.",
    whatsappNumber: "254745043121",
  },
  {
    id: "agent-002",
    name: "Juma K.",
    initials: "JK",
    role: "Land & plots advisor",
    languages: ["English", "Kiswahili"],
    areas: ["Mida Creek", "Local Ocean"],
    blurb: "Guides buyers through title searches, surveyors and county approvals without the runaround.",
    whatsappNumber: "254745043121",
  },
  {
    id: "agent-003",
    name: "Neema T.",
    initials: "NT",
    role: "Rentals & holiday homes",
    languages: ["English", "Kiswahili", "Italian"],
    areas: ["Blue Lagoon", "Watamu Beach"],
    blurb: "Matches seasonal renters with furnished homes and handles viewings end to end.",
    whatsappNumber: "254745043121",
  },
];
