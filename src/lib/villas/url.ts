/**
 * URL + IP guards for user-supplied iCal feeds (SSRF defence, shared by the
 * form validation and the server-side fetcher).
 *
 * Rules:
 *  - Only https:// URLs on the standard port, no embedded credentials.
 *  - Hostnames that are obviously local (localhost, *.local, *.internal, …)
 *    are rejected before any DNS lookup.
 *  - Any IP literal — IPv4 or IPv6 — must be a public internet address.
 *  - The fetcher additionally resolves DNS and rejects the request when any
 *    resolved address is private, loopback, link-local, CGNAT, multicast,
 *    documentation, etc. (see `isPrivateAddress`).
 *
 * This module is pure TypeScript (no Node built-ins) so it can run in client
 * validation too; DNS resolution and socket pinning live in fetch-ical.ts.
 */

export type IcalUrlCheck =
  | { ok: true; url: string; hostname: string }
  | { ok: false; message: string };

const MAX_URL_LENGTH = 2048;

const BLOCKED_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home.arpa",
  ".test",
  ".invalid",
  ".example",
  ".onion",
];

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata",
  "metadata.google.internal",
  "instance-data",
  "instance-data.ec2.internal",
]);

function ipv4Octets(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const octets: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith("0")) return null;
    const value = Number(part);
    if (value > 255) return null;
    octets.push(value);
  }
  return octets;
}

function isPrivateIpv4(octets: number[]): boolean {
  const [a, b, c] = octets;
  if (a === 0) return true; // 0.0.0.0/8 "this network"
  if (a === 10) return true; // 10/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64/10 CGNAT
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12 private
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0/24, TEST-NET-1
  if (a === 192 && b === 88 && c === 99) return true; // 6to4 relay anycast
  if (a === 192 && b === 168) return true; // 192.168/16 private
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking 198.18/15
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast + reserved + broadcast
  return false;
}

function parseIpv6Groups(part: string): number[] | null {
  if (!part) return [];
  const groups = part.split(":");
  const out: number[] = [];
  for (const group of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(group)) return null;
    out.push(parseInt(group, 16));
  }
  return out;
}

function ipv6Bytes(ip: string): number[] | null {
  let address = ip.toLowerCase();
  const zone = address.indexOf("%");
  if (zone >= 0) address = address.slice(0, zone);
  if (!address.includes(":")) return null;

  // Convert a trailing embedded IPv4 address into two hex groups.
  if (address.includes(".")) {
    const lastColon = address.lastIndexOf(":");
    const v4 = ipv4Octets(address.slice(lastColon + 1));
    if (!v4) return null;
    const high = ((v4[0] << 8) | v4[1]).toString(16);
    const low = ((v4[2] << 8) | v4[3]).toString(16);
    address = `${address.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = address.split("::");
  if (halves.length > 2) return null;

  let groups: number[];
  if (halves.length === 2) {
    const left = parseIpv6Groups(halves[0]);
    const right = parseIpv6Groups(halves[1]);
    if (!left || !right) return null;
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    groups = [...left, ...new Array<number>(missing).fill(0), ...right];
  } else {
    const parsed = parseIpv6Groups(address);
    if (!parsed || parsed.length !== 8) return null;
    groups = parsed;
  }

  const bytes: number[] = [];
  for (const group of groups) {
    bytes.push((group >> 8) & 0xff, group & 0xff);
  }
  return bytes;
}

function isPrivateIpv6(bytes: number[]): boolean {
  const b = bytes;
  // Global unicast is 2000::/3; everything else (::, ::1, ULA, link-local,
  // multicast, NAT64, IPv4-mapped) is blocked.
  if ((b[0] & 0xe0) !== 0x20) return true;
  // 2001:db8::/32 documentation
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] === 0x0d && b[3] === 0xb8) return true;
  // 2001:0000::/23 IETF protocol assignments (Teredo, benchmarking, ORCHID)
  if (b[0] === 0x20 && b[1] === 0x01 && b[2] <= 0x01) return true;
  // 2002::/16 6to4 (can tunnel to private IPv4)
  if (b[0] === 0x20 && b[1] === 0x02) return true;
  // 3fff::/20 documentation
  if (b[0] === 0x3f && b[1] === 0xff && b[2] < 0x10) return true;
  return false;
}

/**
 * True for private, loopback, link-local, CGNAT, multicast, reserved,
 * documentation and otherwise non-public addresses. Invalid input is treated
 * as private (fail closed).
 */
export function isPrivateAddress(address: string): boolean {
  const cleaned = address.trim().replace(/^\[|\]$/g, "");
  if (!cleaned) return true;
  const v4 = ipv4Octets(cleaned);
  if (v4) return isPrivateIpv4(v4);
  const v6 = ipv6Bytes(cleaned);
  if (v6) return isPrivateIpv6(v6);
  return true;
}

/** True when `host` is an IP literal (v4 or v6). */
export function isIpLiteral(host: string): boolean {
  const cleaned = host.trim().replace(/^\[|\]$/g, "");
  return Boolean(ipv4Octets(cleaned) || ipv6Bytes(cleaned));
}

export function normalizeHostname(hostname: string): string {
  return hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.+$/, "")
    .toLowerCase();
}

function isBlockedHostname(hostname: string): boolean {
  if (BLOCKED_HOSTS.has(hostname)) return true;
  return BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix));
}

/**
 * Validate the syntax and host of a user-supplied iCal URL. Does not perform
 * DNS resolution — call `resolveSafeIcalUrl()` in fetch-ical.ts before any
 * network request.
 */
export function validateIcalUrlSyntax(raw: string): IcalUrlCheck {
  const input = raw.trim();
  if (!input) return { ok: false, message: "Paste your iCal URL" };
  if (input.length > MAX_URL_LENGTH) {
    return { ok: false, message: "That URL is too long" };
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, message: "That doesn't look like a valid URL" };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, message: "Use an https:// calendar link" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, message: "Remove the username and password from the URL" };
  }
  if (parsed.port && parsed.port !== "443") {
    return { ok: false, message: "Use the standard https port (443)" };
  }

  const hostname = normalizeHostname(parsed.hostname);
  if (!hostname) {
    return { ok: false, message: "That URL is missing a hostname" };
  }
  if (isBlockedHostname(hostname)) {
    return { ok: false, message: "That hostname isn't allowed" };
  }
  if (isIpLiteral(hostname)) {
    if (isPrivateAddress(hostname)) {
      return { ok: false, message: "That address isn't a public internet host" };
    }
  } else if (!hostname.includes(".")) {
    return { ok: false, message: "Enter a full public hostname" };
  }

  parsed.hash = "";
  return { ok: true, url: parsed.toString(), hostname };
}
