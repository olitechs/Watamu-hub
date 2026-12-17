import "server-only";

import { timingSafeEqual } from "crypto";
import { z } from "zod";

/**
 * Shared helpers for the JSON API routes (`/api/cron/*`, `/api/ical/*`).
 *
 * Every error response uses the same envelope so monitoring, smoke tests and
 * the README can rely on one shape:
 *
 *   { "ok": false, "error": { "code": "unauthorized", "message": "…" } }
 *
 * Success responses keep their route-specific fields and always include
 * `ok: true`.
 */

export interface ApiErrorBody {
  ok: false;
  error: {
    /** Stable machine-readable code, e.g. `unauthorized`. */
    code: string;
    /** Short human-readable explanation; never contains secrets. */
    message: string;
  };
}

/** Build a consistent JSON error response. */
export function apiError(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): Response {
  const body: ApiErrorBody = { ok: false, error: { code, message } };
  return Response.json(body, { status, headers });
}

/** `Authorization: Bearer <token>` parsed with Zod before any comparison. */
const bearerSchema = z
  .string()
  .trim()
  .regex(/^Bearer\s+(\S+)$/i, "Expected `Authorization: Bearer <token>`")
  .transform((value) => value.replace(/^Bearer\s+/i, ""));

export type CronAuthResult =
  | { ok: true }
  | { ok: false; response: Response };

/**
 * Verify the `Authorization: Bearer ${CRON_SECRET}` header Vercel Cron sends.
 *
 * Returns a ready-made 503/401 response on failure. The token comparison is
 * timing-safe; the raw header is parsed with Zod first so malformed headers
 * fail closed with a clear code.
 */
export function authorizeCron(request: Request): CronAuthResult {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return {
      ok: false,
      response: apiError(
        503,
        "cron_unconfigured",
        "CRON_SECRET is not configured",
      ),
    };
  }

  const parsed = bearerSchema.safeParse(
    request.headers.get("authorization") ?? "",
  );
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError(
        401,
        "unauthorized",
        "Missing or malformed Authorization header",
      ),
    };
  }

  const provided = Buffer.from(parsed.data);
  const expected = Buffer.from(secret);
  const matches =
    provided.length === expected.length && timingSafeEqual(provided, expected);

  if (!matches) {
    return {
      ok: false,
      response: apiError(401, "unauthorized", "Invalid cron credentials"),
    };
  }

  return { ok: true };
}
