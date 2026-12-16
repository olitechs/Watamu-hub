import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client using the service-role key.
 *
 * The service-role key bypasses Row Level Security, so this client must
 * never be instantiated or used in browser code. `import "server-only"` at
 * the top guarantees the bundler keeps it out of the client bundle.
 *
 * Returns null when env vars are missing so callers degrade gracefully in
 * local/dev setups without Supabase configured.
 */
let cached: SupabaseClient | null = null;

export function createAdminClient(): SupabaseClient | null {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn(
      "[supabase/admin] SUPABASE_SERVICE_ROLE_KEY not set; admin client disabled.",
    );
    return null;
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
