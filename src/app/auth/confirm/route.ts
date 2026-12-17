import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { safeAdminNext } from "@/lib/admin/next";

/**
 * Supabase Auth magic-link callback: `GET /auth/confirm`.
 *
 * Handles both shapes a magic link can arrive in:
 *  - `?code=...` (PKCE flow — Supabase's default with @supabase/ssr)
 *  - `?token_hash=...&type=email` (if the magic-link email template is
 *    customised to forward the token hash directly)
 *
 * On success the session cookies are written to the redirect response and the
 * user is sent to `/admin` (or a safe `/admin/...` `next` path). The admin
 * role itself is verified server-side by the DAL — a non-admin who completes
 * sign-in still cannot enter /admin.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = safeAdminNext(searchParams.get("next"));

  const loginRedirect = (error: string) => {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    url.searchParams.set("error", error);
    return NextResponse.redirect(url);
  };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return loginRedirect("unconfigured");
  }

  if (!code && !(tokenHash && type)) {
    return loginRedirect("auth");
  }

  const response = NextResponse.redirect(new URL(next, request.url));

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({
        token_hash: tokenHash as string,
        type: type as EmailOtpType,
      });

  if (result.error) {
    console.error(
      "[auth/confirm] verification failed",
      JSON.stringify({ code: result.error.code, message: result.error.message }),
    );
    return loginRedirect("auth");
  }

  // Make sure the redirect response is never cached with session cookies.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
