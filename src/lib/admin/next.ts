/**
 * Only allow post-login redirects to /admin pages. Anything else (external
 * URLs, protocol-relative URLs, the login page itself) falls back to /admin.
 */
export function safeAdminNext(raw: string | null | undefined): string {
  if (!raw) return "/admin";
  if (!raw.startsWith("/admin") || raw.startsWith("//") || raw.includes("\\")) {
    return "/admin";
  }
  if (raw.startsWith("/admin/login")) return "/admin";
  return raw;
}
