import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

export interface SessionUpdateResult {
  response: NextResponse;
  user: User | null;
  /** False when Supabase env vars are missing (auth cannot work). */
  configured: boolean;
}

/**
 * Refresh the Supabase Auth session cookies for an incoming request.
 *
 * Used by `src/proxy.ts` (the Next.js 16 replacement for middleware) for the
 * optimistic `/admin` route check. The authoritative admin-role check lives
 * in the Data Access Layer (`src/lib/admin/dal.ts`) and in every server
 * action.
 */
export async function updateSession(request: NextRequest): Promise<SessionUpdateResult> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });

  if (!url || !anonKey) {
    return { response, user: null, configured: false };
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // getUser() validates the token with Supabase Auth and refreshes expired
  // sessions (writing the refreshed cookies through setAll above).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user: user ?? null, configured: true };
}
