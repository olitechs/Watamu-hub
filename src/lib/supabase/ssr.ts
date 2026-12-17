import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/**
 * Cookie-bound Supabase client for Supabase Auth (email magic link) in
 * Server Components, Server Actions and Route Handlers.
 *
 * Created fresh per request (never cached) so token refreshes write back to
 * the current session's cookies. Returns null when Supabase env vars are
 * missing, so the site still runs with an empty `.env.local`.
 */
export async function createSupabaseServerAuthClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // `src/proxy.ts` refreshes sessions for /admin requests; Server
          // Actions and Route Handlers can set cookies normally.
        }
      },
    },
  });
}
