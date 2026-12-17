import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

const ADMIN_LOGIN_PATH = "/admin/login";
const VILLAS_LOGIN_PATH = "/villas/login";

/**
 * Next.js 16 Proxy (replaces middleware).
 *
 * Runs for the protected dashboards (`/admin*`, `/villas/dashboard*`) and
 * performs the optimistic auth check the Next.js docs recommend: refresh the
 * Supabase session cookies and redirect when there is no signed-in user.
 * Role checks (`profiles.role = 'admin'` / `'owner'`) are enforced by the Data
 * Access Layers in `src/lib/admin/dal.ts` and `src/lib/villas/dal.ts`, and
 * again in every server action — never relying on this proxy alone.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response, user, configured } = await updateSession(request);

  const isLogin =
    pathname === ADMIN_LOGIN_PATH || pathname === VILLAS_LOGIN_PATH;
  if (isLogin) return response;

  const isVillas =
    pathname === "/villas/dashboard" ||
    pathname.startsWith("/villas/dashboard/");
  const loginPath = isVillas ? VILLAS_LOGIN_PATH : ADMIN_LOGIN_PATH;
  const homePath = isVillas ? "/villas/dashboard" : "/admin";

  const hasSupabaseCookie = request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"),
    );

  // Session-refresh requests (Supabase may call back with a `code` param)
  // are handled by /auth/confirm, not here.
  if (!configured) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = loginPath;
    loginUrl.search = "?error=unconfigured";
    return NextResponse.redirect(loginUrl);
  }

  if (!user) {
    // When there was no session cookie at all, remember where the user was
    // heading so the login page can send them back after signing in.
    if (!hasSupabaseCookie && pathname !== homePath) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = loginPath;
      loginUrl.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(loginUrl);
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = loginPath;
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/villas/dashboard",
    "/villas/dashboard/:path*",
  ],
};
