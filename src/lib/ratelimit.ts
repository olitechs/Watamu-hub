/**
 * Hashed-identifier rate limiting backed by Supabase.
 *
 * `checkRateLimit(action, key, max, windowSeconds)` hashes `key` together
 * with `IP_HASH_SALT`, then calls the SQL function
 * `enforce_rate_limit(action, key_hash, max, window)`. It returns
 * `{ allowed, remaining }`. When Supabase isn't configured it fails open
 * (`allowed: true`) so the site keeps working locally.
 *
 * Raw identifiers (IPs, phones) are never stored — only a salted SHA-256
 * hash lives in `public.rate_limits`.
 */

import { createHash } from "crypto";

import { createAdminClient } from "@/lib/supabase/admin";

const SALT = process.env.IP_HASH_SALT ?? "watamu-hub-dev-salt";

export interface RateLimitResult {
  allowed: boolean;
  /** Approximate calls left before the limit is hit (may be 0). */
  remaining: number;
}

/** Salted SHA-256 of an identifier — raw identifiers never leave this module. */
export function hashKey(identifier: string): string {
  return createHash("sha256").update(`${SALT}:${identifier}`).digest("hex");
}

/**
 * Check + consume one rate-limit token for `(action, key)` within a window.
 *
 * @param action   logical bucket, e.g. "status-report" or "property-enquiry"
 * @param key      raw identifier to hash (IP address, phone, …)
 * @param max      max hits allowed in the window
 * @param windowSeconds window length in seconds
 */
export async function checkRateLimit({
  action,
  key,
  max,
  windowSeconds,
}: {
  action: string;
  key: string;
  max: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const supabase = createAdminClient();
  if (!supabase) {
    // No Supabase configured (local preview) — fail open, no rate limiting.
    return { allowed: true, remaining: max };
  }

  const keyHash = hashKey(key);
  const { data: allowed, error } = await supabase.rpc("enforce_rate_limit", {
    p_action: action,
    p_key_hash: keyHash,
    p_max: max,
    // `p_window interval` — a Postgres interval literal.
    p_window: `${windowSeconds} seconds`,
  });

  if (error) {
    console.error("[ratelimit] enforce_rate_limit failed:", error.message);
    // Fail open: never block a user because the rate-limiter itself errored.
    return { allowed: true, remaining: max };
  }

  return {
    allowed: allowed === true,
    remaining: Math.max(0, max - 1),
  };
}
