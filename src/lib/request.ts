import "server-only";

import { headers } from "next/headers";

/** Best-effort client IP from proxy headers (used as a hashed rate-limit key). */
export async function clientIp(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return list.get("x-real-ip") ?? "unknown";
}

/** Resolve the public origin used for magic-link redirect URLs and exports. */
export async function requestOrigin(): Promise<string> {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (fromEnv) return fromEnv;

  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  if (!host) return "http://localhost:3000";
  const isLocal = host.startsWith("localhost") || host.startsWith("127.");
  const proto = list.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}
