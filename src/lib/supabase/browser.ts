import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser-side Supabase client using the public anon key.
 *
 * Returns null when env vars are missing so the page degrades gracefully
 * (mock data / WhatsApp fallbacks) in local/dev setups.
 */
let cached: SupabaseClient | null = null;

export function createBrowserClient(): SupabaseClient | null {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  cached = createClient(url, key);
  return cached;
}
