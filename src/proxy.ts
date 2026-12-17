import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

const LOGIN_PATH = "/admin/login";

/**
 * Next.js 16 Proxy (replaces middleware).
 *
 * Runs only for `/admin` routes and performs the optimistic auth check the
 * Next.js docs recommend: refresh the Supabase session cookies, redirect if
 * there is no signed-in user, and let the Data Access Layer verify
 * `profiles.role = 'admin'` against the database (the secure check).
 *
 * Server actions are POSTs to the page route they are used on, so the admin
 * server actions in `/admin` also verify the admin role themselves — never
 * relying on this proxy alone.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response, user, configured } = await updateSession(request);

  const isLogin = pathname === LOGIN_PATH;
  const hasSupabaseCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));

  // Session-refresh requests (Supabase may call back with a `code` param)
  // are handled by /auth/confirm, not here.
  if (isLogin) {
    return response;
  }

  if (!configured) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = LOGIN_PATH;
    loginUrl.search = "?error=unconfigured";
    return NextResponse.redirect(loginUrl);
  }

  if (!user) {
    // When there was no session cookie at all, remember where the admin was
    // heading so /admin/login can send them back after signing in.
    if (!hasSupabaseCookie && pathname !== "/admin") {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = LOGIN_PATH;
      loginUrl.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(loginUrl);
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = LOGIN_PATH;
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
