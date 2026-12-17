/**
 * Central rate-limit policy. Every public write and sign-in path reads its
 * bucket from here so limits are documented in one place and cannot drift
 * between actions.
 *
 * `action` is the bucket name stored in `public.rate_limits` (never a raw IP);
 * `key` is supplied by the caller (hashed IP, owner id, …).
 */
export interface RateLimitPolicy {
  action: string;
  max: number;
  windowSeconds: number;
}

export const RATE_LIMITS = {
  /** Property enquiry form — public write. */
  propertyEnquiry: {
    action: "property-enquiry",
    max: 5,
    windowSeconds: 600,
  },
  /** Catch Board "post today's catch" — public write. */
  catchListing: {
    action: "catch-listing",
    max: 5,
    windowSeconds: 600,
  },
  /** Fundi Finder join application — public write. */
  fundiJoin: {
    action: "fundi-join",
    max: 3,
    windowSeconds: 600,
  },
  /** Fundi Finder vote — public write. */
  fundiVote: {
    action: "fundi-vote",
    max: 20,
    windowSeconds: 600,
  },
  /** Status Board report — public write. */
  statusReport: {
    action: "status-report",
    max: 5,
    windowSeconds: 60,
  },
  /** Owner "Sync now" (force) — authenticated but expensive (outbound fetch). */
  villaSyncForce: {
    action: "villa-sync-force",
    max: 12,
    windowSeconds: 600,
  },
  /** Admin magic-link sign-in. */
  adminMagicLink: {
    action: "admin-magic-link",
    max: 5,
    windowSeconds: 600,
  },
  /** Villa owner magic-link sign-in. */
  ownerMagicLink: {
    action: "owner-magic-link",
    max: 5,
    windowSeconds: 600,
  },
} as const satisfies Record<string, RateLimitPolicy>;
