/**
 * Safe post-auth redirect paths for both protected areas:
 *  - /admin (staff)
 *  - /villas/dashboard (villa owners)
 *
 * Only same-origin paths under the matching dashboard are accepted; anything
 * else (external URLs, protocol-relative URLs, login pages, backslashes or
 * control characters) falls back to that area's home.
 */

function isSafeLocalPath(raw: string): boolean {
  if (!raw.startsWith("/") || raw.startsWith("//")) return false;
  if (raw.includes("\\") || raw.includes("\0")) return false;
  if (/[\r\n]/.test(raw)) return false;
  return true;
}

function pathnameOf(raw: string): string {
  return raw.split(/[?#]/, 1)[0] ?? "";
}

export function safeAdminNext(raw: string | null | undefined): string {
  const fallback = "/admin";
  if (!raw || !isSafeLocalPath(raw)) return fallback;
  const path = pathnameOf(raw);
  if (path !== "/admin" && !path.startsWith("/admin/")) return fallback;
  if (path.startsWith("/admin/login")) return fallback;
  return raw;
}

export function safeVillasNext(raw: string | null | undefined): string {
  const fallback = "/villas/dashboard";
  if (!raw || !isSafeLocalPath(raw)) return fallback;
  const path = pathnameOf(raw);
  if (
    path !== "/villas/dashboard" &&
    !path.startsWith("/villas/dashboard/")
  ) {
    return fallback;
  }
  return raw;
}

/** Used by /auth/confirm, which serves both staff and owner magic links. */
export function safeAuthNext(raw: string | null | undefined): string {
  if (!raw || !isSafeLocalPath(raw)) return "/admin";
  const path = pathnameOf(raw);
  if (path === "/admin" || path.startsWith("/admin/")) {
    return safeAdminNext(raw);
  }
  if (path === "/villas/dashboard" || path.startsWith("/villas/dashboard/")) {
    return safeVillasNext(raw);
  }
  return "/admin";
}
