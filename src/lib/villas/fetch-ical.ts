import "server-only";

import { lookup as dnsLookup } from "node:dns/promises";
import type { ClientRequest } from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";

import {
  isIpLiteral,
  isPrivateAddress,
  validateIcalUrlSyntax,
} from "@/lib/villas/url";

/**
 * SSRF-safe iCal fetcher.
 *
 * Defences, in order:
 *  1. `validateIcalUrlSyntax` — https only, standard port, no credentials,
 *     no obvious local hostnames.
 *  2. DNS resolution (with timeout) — every resolved address is checked
 *     against `isPrivateAddress`; loopback, RFC1918, CGNAT, link-local,
 *     multicast, documentation and IPv6 equivalents are rejected.
 *  3. The validated address is pinned through a custom `lookup` passed to
 *     `https.request`, so a second DNS answer (DNS rebinding) cannot swap in
 *     a private IP between the check and the connection. TLS still verifies
 *     the certificate against the original hostname via SNI + Host header.
 *  4. Redirects are followed manually (max 3) and each hop is re-validated
 *     through steps 1–3.
 *  5. Hard timeout (10s overall), 1 MB response cap, `Accept-Encoding:
 *     identity` so compressed bombs can't bypass the cap.
 *
 * Error messages are safe to store in `villa_ical_sources.last_error` and
 * never echo the (secret) feed URL.
 */

export const ICAL_MAX_BYTES = 1024 * 1024; // 1 MB
const REQUEST_TIMEOUT_MS = 10_000;
const DNS_TIMEOUT_MS = 5_000;
const MAX_REDIRECTS = 3;

export class IcalFetchError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "IcalFetchError";
    this.code = code;
  }
}

/** Convert any fetch/parse error into a short, URL-free message. */
export function fetchErrorMessage(error: unknown): string {
  if (error instanceof IcalFetchError) return error.message;
  return "Couldn't sync that calendar just now";
}

export interface ResolvedIcalUrl {
  url: URL;
  hostname: string;
  addresses: Array<{ address: string; family: 4 | 6 }>;
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
  code: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new IcalFetchError(message, code)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Validate syntax, resolve DNS and reject any non-public destination.
 * Exported so the "add source" action can fail fast before storing a URL.
 */
export async function resolveSafeIcalUrl(raw: string): Promise<ResolvedIcalUrl> {
  const checked = validateIcalUrlSyntax(raw);
  if (!checked.ok) {
    throw new IcalFetchError(checked.message, "blocked_url");
  }

  const url = new URL(checked.url);
  const hostname = checked.hostname;
  let addresses: Array<{ address: string; family: 4 | 6 }>;

  if (isIpLiteral(hostname)) {
    addresses = [
      { address: hostname, family: hostname.includes(":") ? 6 : 4 },
    ];
  } else {
    let resolved: Array<{ address: string; family: number }>;
    try {
      resolved = await withTimeout(
        dnsLookup(hostname, { all: true, verbatim: true }),
        DNS_TIMEOUT_MS,
        "That hostname took too long to resolve",
        "dns_timeout",
      );
    } catch (error) {
      if (error instanceof IcalFetchError) throw error;
      throw new IcalFetchError("Couldn't resolve that hostname", "dns_error");
    }
    if (!resolved || resolved.length === 0) {
      throw new IcalFetchError("Couldn't resolve that hostname", "dns_error");
    }
    addresses = resolved.map((entry) => ({
      address: entry.address,
      family: entry.family === 6 ? (6 as const) : (4 as const),
    }));
  }

  if (addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new IcalFetchError(
      "That hostname resolves to a private address, so it can't be fetched",
      "blocked_address",
    );
  }

  return { url, hostname, addresses };
}

type RequestResult =
  | { type: "redirect"; location: string }
  | { type: "ok"; text: string };

function requestOnce(target: ResolvedIcalUrl): Promise<RequestResult> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout: { id?: ReturnType<typeof setTimeout> } = {};

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (timeout.id) clearTimeout(timeout.id);
      fn();
    };
    const fail = (message: string, code: string) =>
      finish(() => reject(new IcalFetchError(message, code)));

    const first = target.addresses[0];
    // Node calls lookup with `all: true` when happy-eyeballs is enabled; in
    // both shapes we return only the addresses validated above.
    const pinnedLookup = ((
      _hostname: string,
      options: { all?: boolean } | undefined,
      callback: (...args: unknown[]) => void,
    ) => {
      if (options?.all) {
        callback(null, target.addresses);
      } else {
        callback(null, first.address, first.family);
      }
    }) as unknown as LookupFunction;

    let req: ClientRequest;
    try {
      req = https.request(
        {
          protocol: "https:",
          hostname: target.hostname,
          port: 443,
          path: `${target.url.pathname}${target.url.search}`,
          method: "GET",
          servername: isIpLiteral(target.hostname) ? undefined : target.hostname,
          headers: {
            Host: target.url.host,
            Accept: "text/calendar, text/plain;q=0.9, */*;q=0.1",
            "Accept-Encoding": "identity",
            "User-Agent": "WatamuHub-VillaSync/1.0",
          },
          lookup: pinnedLookup,
          timeout: REQUEST_TIMEOUT_MS,
        },
        (res) => {
          const status = res.statusCode ?? 0;

          if (status >= 300 && status < 400) {
            const location = res.headers.location;
            if (!location) {
              res.resume();
              fail("The calendar link redirected without a destination", "http_error");
              return;
            }
            finish(() => resolve({ type: "redirect", location }));
            res.destroy();
            return;
          }

          if (status !== 200) {
            res.resume();
            fail(`The calendar server returned HTTP ${status}`, "http_status");
            return;
          }

          const chunks: Buffer[] = [];
          let total = 0;

          res.on("data", (chunk: Buffer | string) => {
            if (settled) return;
            const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
            total += buffer.length;
            if (total > ICAL_MAX_BYTES) {
              fail("That calendar file is too large (limit 1 MB)", "too_large");
              req.destroy();
              return;
            }
            chunks.push(buffer);
          });
          res.on("end", () => {
            if (settled) return;
            finish(() =>
              resolve({ type: "ok", text: Buffer.concat(chunks).toString("utf8") }),
            );
          });
          res.on("error", () => fail("The calendar connection failed", "network"));
        },
      );
    } catch {
      fail("The calendar request couldn't be started", "network");
      return;
    }

    timeout.id = setTimeout(() => {
      req.destroy();
      fail("The calendar request timed out", "timeout");
    }, REQUEST_TIMEOUT_MS);

    req.on("timeout", () => {
      req.destroy();
      fail("The calendar request timed out", "timeout");
    });
    req.on("error", () => fail("The calendar connection failed", "network"));
    req.end();
  });
}

/**
 * Fetch an iCal feed from a user-supplied URL with SSRF protection.
 * Follows up to 3 https redirects, re-validating every hop.
 */
export async function fetchIcal(
  rawUrl: string,
): Promise<{ url: string; text: string }> {
  let currentUrl = rawUrl.trim();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const target = await resolveSafeIcalUrl(currentUrl);
    const result = await requestOnce(target);

    if (result.type === "redirect") {
      if (hop === MAX_REDIRECTS) {
        throw new IcalFetchError("The calendar link redirected too many times", "too_many_redirects");
      }
      try {
        currentUrl = new URL(result.location, target.url).toString();
      } catch {
        throw new IcalFetchError("The calendar link redirected to an invalid URL", "http_error");
      }
      continue;
    }

    if (!/BEGIN:VCALENDAR/i.test(result.text)) {
      throw new IcalFetchError(
        "That link didn't return an iCalendar feed",
        "invalid_calendar",
      );
    }

    return { url: target.url.toString(), text: result.text };
  }

  throw new IcalFetchError("The calendar link redirected too many times", "too_many_redirects");
}
