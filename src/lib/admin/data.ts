import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { getAdminUser, type AdminUser } from "@/lib/admin/dal";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin data loaders.
 *
 * Every loader calls `getAdminUser()` (the DAL check against Supabase Auth +
 * `profiles.role`) BEFORE creating the service-role client. A caller who is
 * not a signed-in admin gets `reason: "unauthorized"` and no query runs.
 */

export type AdminDataResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: "unauthorized" | "unconfigured" | "error";
      message: string;
    };

type AdminContext =
  | { ok: true; admin: SupabaseClient; actor: AdminUser }
  | Extract<AdminDataResult<never>, { ok: false }>;

async function adminContext(): Promise<AdminContext> {
  const actor = await getAdminUser();
  if (!actor) {
    return {
      ok: false,
      reason: "unauthorized",
      message: "You need to be signed in as an admin to view this.",
    };
  }
  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      reason: "unconfigured",
      message:
        "Supabase is not configured. Add the Supabase environment variables and reload.",
    };
  }
  return { ok: true, admin, actor };
}

interface DbError {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

function logError(context: string, error: DbError) {
  console.error(
    `[admin/data] ${context}`,
    JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    }),
  );
}

function dbFailure<T>(context: string, error: DbError): AdminDataResult<T> {
  logError(context, error);
  return {
    ok: false,
    reason: "error",
    message: "We couldn't load this data just now. Please refresh and try again.",
  };
}

function oneOf<T extends string>(
  value: string,
  allowed: readonly T[],
  fallback: T,
): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ModerationStatus = "pending" | "approved" | "rejected";
export type PropertyType = "villa" | "house" | "apartment" | "land";
export type ListingStatus = "for-sale" | "for-rent" | "just-listed";
export type StatusUtility = "water" | "power" | "gas";
export type StatusKind = "active" | "restored";

export interface AdminFundi {
  id: string;
  createdAt: string;
  slug: string;
  name: string;
  trade: string;
  areas: string[];
  languages: string[];
  bio: string;
  phone: string;
  photoPath: string | null;
  status: ModerationStatus;
  score: number;
}

export interface AdminCatchListing {
  id: string;
  sellerName: string;
  phone: string;
  species: string;
  pricePerKg: number;
  quantityKg: number;
  landingSite: string;
  photoPath: string | null;
  status: ModerationStatus;
  createdAt: string;
  expiresAt: string;
  expired: boolean;
}

export interface AdminProperty {
  id: string;
  createdAt: string;
  slug: string;
  title: string;
  area: string;
  type: PropertyType;
  status: ListingStatus;
  priceKes: number;
  isMonthly: boolean;
  beds: number | null;
  baths: number | null;
  sizeSqm: number;
  features: string[];
  description: string;
  hasVirtualTour: boolean;
  agentId: string;
  agentName: string | null;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  approved: boolean;
  expiresAt: string | null;
  source: string;
}

export interface AdminAgent {
  id: string;
  createdAt: string;
  name: string;
  initials: string;
  role: string;
  languages: string[];
  areas: string[];
  blurb: string;
  whatsappNumber: string;
  isActive: boolean;
}

export interface AdminStatusReport {
  id: string;
  createdAt: string;
  utility: StatusUtility;
  status: StatusKind;
  area: string;
  note: string;
  phone: string | null;
  source: string;
  expiresAt: string;
  expired: boolean;
}

export interface AdminEnquiry {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  email: string | null;
  propertySlug: string | null;
  message: string;
  source: string;
  contactedAt: string | null;
}

export interface AuditEntry {
  id: string;
  createdAt: string;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
}

export interface AdminCounts {
  pendingFundis: number;
  approvedFundis: number;
  pendingProperties: number;
  approvedProperties: number;
  newEnquiries: number;
  liveCatch: number;
  liveStatusReports: number;
  activeAgents: number;
  auditEntries: number;
}

export type PropertyFilter = "pending" | "approved" | "all";
export type EnquiryFilter = "all" | "new" | "contacted";
export type FundiFilter = ModerationStatus | "all";
export type CatchFilter = ModerationStatus | "all";

// ---------------------------------------------------------------------------
// Row shapes (snake_case from Postgres)
// ---------------------------------------------------------------------------

interface FundiRow {
  id: string;
  created_at: string;
  slug: string;
  name: string;
  trade: string;
  areas: string[] | null;
  languages: string[] | null;
  bio: string;
  phone: string;
  photo_path: string | null;
  status: string;
  score: number | null;
}

function toAdminFundi(row: FundiRow): AdminFundi {
  return {
    id: row.id,
    createdAt: row.created_at,
    slug: row.slug,
    name: row.name,
    trade: row.trade,
    areas: row.areas ?? [],
    languages: row.languages ?? [],
    bio: row.bio,
    phone: row.phone,
    photoPath: row.photo_path,
    status: oneOf(row.status, ["pending", "approved", "rejected"] as const, "pending"),
    score: Number(row.score ?? 0),
  };
}

interface CatchRow {
  id: string;
  seller_name: string;
  phone: string;
  species: string;
  price_per_kg: number | string;
  quantity_kg: number | string;
  landing_site: string;
  photo_path: string | null;
  status: string;
  created_at: string;
  expires_at: string;
}

function toAdminCatch(row: CatchRow, nowMs: number): AdminCatchListing {
  const expiresMs = new Date(row.expires_at).getTime();
  return {
    id: row.id,
    sellerName: row.seller_name,
    phone: row.phone,
    species: row.species,
    pricePerKg: Number(row.price_per_kg),
    quantityKg: Number(row.quantity_kg),
    landingSite: row.landing_site,
    photoPath: row.photo_path,
    status: oneOf(row.status, ["pending", "approved", "rejected"] as const, "pending"),
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    expired: Number.isFinite(expiresMs) && expiresMs <= nowMs,
  };
}

interface PropertyRow {
  id: string;
  created_at: string;
  slug: string;
  title: string;
  area: string;
  type: string;
  status: string;
  price_kes: number | string;
  is_monthly: boolean;
  beds: number | null;
  baths: number | null;
  size_sqm: number;
  features: string[] | null;
  description: string;
  has_virtual_tour: boolean;
  agent_id: string;
  image_src: string;
  image_alt: string;
  image_width: number;
  image_height: number;
  approved: boolean;
  expires_at: string | null;
  source: string;
}

function toAdminProperty(row: PropertyRow, agentNames: Map<string, string>): AdminProperty {
  return {
    id: row.id,
    createdAt: row.created_at,
    slug: row.slug,
    title: row.title,
    area: row.area,
    type: oneOf(row.type, ["villa", "house", "apartment", "land"] as const, "villa"),
    status: oneOf(
      row.status,
      ["for-sale", "for-rent", "just-listed"] as const,
      "for-sale",
    ),
    priceKes: Number(row.price_kes),
    isMonthly: row.is_monthly,
    beds: row.beds,
    baths: row.baths,
    sizeSqm: Number(row.size_sqm),
    features: row.features ?? [],
    description: row.description,
    hasVirtualTour: row.has_virtual_tour,
    agentId: row.agent_id,
    agentName: agentNames.get(row.agent_id) ?? null,
    imageSrc: row.image_src,
    imageAlt: row.image_alt,
    imageWidth: row.image_width,
    imageHeight: row.image_height,
    approved: row.approved,
    expiresAt: row.expires_at,
    source: row.source,
  };
}

interface AgentRow {
  id: string;
  created_at: string;
  name: string;
  initials: string;
  role: string;
  languages: string[] | null;
  areas: string[] | null;
  blurb: string | null;
  whatsapp_number: string;
  is_active: boolean;
}

function toAdminAgent(row: AgentRow): AdminAgent {
  return {
    id: row.id,
    createdAt: row.created_at,
    name: row.name,
    initials: row.initials,
    role: row.role,
    languages: row.languages ?? [],
    areas: row.areas ?? [],
    blurb: row.blurb ?? "",
    whatsappNumber: row.whatsapp_number,
    isActive: row.is_active,
  };
}

interface StatusReportRow {
  id: string;
  created_at: string;
  utility: string;
  status: string;
  area: string;
  note: string | null;
  phone: string | null;
  source: string;
  expires_at: string;
}

function toAdminStatusReport(row: StatusReportRow, nowMs: number): AdminStatusReport {
  const expiresMs = new Date(row.expires_at).getTime();
  return {
    id: row.id,
    createdAt: row.created_at,
    utility: oneOf(row.utility, ["water", "power", "gas"] as const, "power"),
    status: oneOf(row.status, ["active", "restored"] as const, "active"),
    area: row.area,
    note: row.note ?? "",
    phone: row.phone,
    source: row.source,
    expiresAt: row.expires_at,
    expired: Number.isFinite(expiresMs) && expiresMs <= nowMs,
  };
}

interface EnquiryRow {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  email: string | null;
  property_slug: string | null;
  message: string | null;
  source: string;
  contacted_at: string | null;
}

function toAdminEnquiry(row: EnquiryRow): AdminEnquiry {
  return {
    id: row.id,
    createdAt: row.created_at,
    name: row.name,
    phone: row.phone,
    email: row.email,
    propertySlug: row.property_slug,
    message: row.message ?? "",
    source: row.source,
    contactedAt: row.contacted_at,
  };
}

interface AuditRow {
  id: string;
  created_at: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: unknown;
}

function toAuditEntry(row: AuditRow): AuditEntry {
  return {
    id: row.id,
    createdAt: row.created_at,
    actorId: row.actor_id,
    actorEmail: row.actor_email,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    details:
      row.details && typeof row.details === "object"
        ? (row.details as Record<string, unknown>)
        : {},
  };
}

// ---------------------------------------------------------------------------
// Fundis
// ---------------------------------------------------------------------------

export async function listAdminFundis(
  filter: FundiFilter = "pending",
): Promise<AdminDataResult<AdminFundi[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  let query = ctx.admin
    .from("fundis")
    .select("*")
    .order("created_at", { ascending: false });
  if (filter !== "all") query = query.eq("status", filter);

  const { data, error } = await query;
  if (error) return dbFailure("fundis list failed", error);
  return { ok: true, data: ((data ?? []) as FundiRow[]).map(toAdminFundi) };
}

export async function getAdminFundi(
  id: string,
): Promise<AdminDataResult<AdminFundi | null>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const { data, error } = await ctx.admin
    .from("fundis")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return dbFailure("fundi lookup failed", error);
  return { ok: true, data: data ? toAdminFundi(data as FundiRow) : null };
}

// ---------------------------------------------------------------------------
// Catch listings
// ---------------------------------------------------------------------------

export async function listAdminCatchListings(
  filter: CatchFilter = "approved",
): Promise<AdminDataResult<AdminCatchListing[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  let query = ctx.admin
    .from("catch_listings")
    .select("*")
    .order("created_at", { ascending: false });
  if (filter !== "all") query = query.eq("status", filter);

  const { data, error } = await query;
  if (error) return dbFailure("catch listings list failed", error);
  const nowMs = Date.now();
  return {
    ok: true,
    data: ((data ?? []) as CatchRow[]).map((row) => toAdminCatch(row, nowMs)),
  };
}

export async function getAdminCatchListing(
  id: string,
): Promise<AdminDataResult<AdminCatchListing | null>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const { data, error } = await ctx.admin
    .from("catch_listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return dbFailure("catch listing lookup failed", error);
  return { ok: true, data: data ? toAdminCatch(data as CatchRow, Date.now()) : null };
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

export async function listAdminProperties(
  filter: PropertyFilter = "pending",
): Promise<AdminDataResult<AdminProperty[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  let query = ctx.admin
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });
  if (filter === "pending") query = query.eq("approved", false);
  if (filter === "approved") query = query.eq("approved", true);

  const [propertiesRes, agentsRes] = await Promise.all([
    query,
    ctx.admin.from("agents").select("id, name"),
  ]);
  if (propertiesRes.error) return dbFailure("properties list failed", propertiesRes.error);
  if (agentsRes.error) return dbFailure("agents lookup failed", agentsRes.error);

  const agentNames = new Map<string, string>();
  for (const agent of (agentsRes.data ?? []) as Array<{ id: string; name: string }>) {
    agentNames.set(agent.id, agent.name);
  }
  return {
    ok: true,
    data: ((propertiesRes.data ?? []) as PropertyRow[]).map((row) =>
      toAdminProperty(row, agentNames),
    ),
  };
}

export async function getAdminProperty(
  id: string,
): Promise<AdminDataResult<AdminProperty | null>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const [propertyRes, agentsRes] = await Promise.all([
    ctx.admin.from("properties").select("*").eq("id", id).maybeSingle(),
    ctx.admin.from("agents").select("id, name"),
  ]);
  if (propertyRes.error) return dbFailure("property lookup failed", propertyRes.error);
  if (agentsRes.error) return dbFailure("agents lookup failed", agentsRes.error);

  if (!propertyRes.data) return { ok: true, data: null };
  const agentNames = new Map<string, string>();
  for (const agent of (agentsRes.data ?? []) as Array<{ id: string; name: string }>) {
    agentNames.set(agent.id, agent.name);
  }
  return {
    ok: true,
    data: toAdminProperty(propertyRes.data as PropertyRow, agentNames),
  };
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export async function listAdminAgents(): Promise<AdminDataResult<AdminAgent[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const { data, error } = await ctx.admin
    .from("agents")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) return dbFailure("agents list failed", error);
  return { ok: true, data: ((data ?? []) as AgentRow[]).map(toAdminAgent) };
}

export async function getAdminAgent(
  id: string,
): Promise<AdminDataResult<AdminAgent | null>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const { data, error } = await ctx.admin
    .from("agents")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return dbFailure("agent lookup failed", error);
  return { ok: true, data: data ? toAdminAgent(data as AgentRow) : null };
}

// ---------------------------------------------------------------------------
// Status reports
// ---------------------------------------------------------------------------

export async function listAdminStatusReports(): Promise<
  AdminDataResult<AdminStatusReport[]>
> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const { data, error } = await ctx.admin
    .from("status_reports")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return dbFailure("status reports list failed", error);
  const nowMs = Date.now();
  return {
    ok: true,
    data: ((data ?? []) as StatusReportRow[]).map((row) =>
      toAdminStatusReport(row, nowMs),
    ),
  };
}

// ---------------------------------------------------------------------------
// Property enquiries (inbox)
// ---------------------------------------------------------------------------

export async function listAdminEnquiries(
  filter: EnquiryFilter = "all",
): Promise<AdminDataResult<AdminEnquiry[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  let query = ctx.admin
    .from("property_enquiries")
    .select("*")
    .order("created_at", { ascending: false });
  if (filter === "new") query = query.is("contacted_at", null);
  if (filter === "contacted") query = query.not("contacted_at", "is", null);

  const { data, error } = await query;
  if (error) return dbFailure("enquiries list failed", error);
  return { ok: true, data: ((data ?? []) as EnquiryRow[]).map(toAdminEnquiry) };
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export async function listAuditLog(limit = 100): Promise<AdminDataResult<AuditEntry[]>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 500);
  const { data, error } = await ctx.admin
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(safeLimit);
  if (error) return dbFailure("audit log list failed", error);
  return { ok: true, data: ((data ?? []) as AuditRow[]).map(toAuditEntry) };
}

// ---------------------------------------------------------------------------
// Dashboard counts
// ---------------------------------------------------------------------------

export async function getAdminCounts(): Promise<AdminDataResult<AdminCounts>> {
  const ctx = await adminContext();
  if (!ctx.ok) return ctx;

  const nowIso = new Date().toISOString();
  const [fundis, properties, enquiries, catchListings, reports, agents, audit] =
    await Promise.all([
      ctx.admin.from("fundis").select("status"),
      ctx.admin.from("properties").select("approved"),
      ctx.admin.from("property_enquiries").select("id", { count: "exact", head: true }).is("contacted_at", null),
      ctx.admin
        .from("catch_listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved")
        .gt("expires_at", nowIso),
      ctx.admin
        .from("status_reports")
        .select("id", { count: "exact", head: true })
        .gt("expires_at", nowIso),
      ctx.admin.from("agents").select("is_active"),
      ctx.admin.from("audit_log").select("id", { count: "exact", head: true }),
    ]);

  for (const [context, result] of [
    ["fundi counts failed", fundis],
    ["property counts failed", properties],
    ["enquiry counts failed", enquiries],
    ["catch counts failed", catchListings],
    ["status report counts failed", reports],
    ["agent counts failed", agents],
    ["audit count failed", audit],
  ] as const) {
    if (result.error) return dbFailure(context, result.error);
  }

  const fundiRows = (fundis.data ?? []) as Array<{ status: string }>;
  const propertyRows = (properties.data ?? []) as Array<{ approved: boolean }>;
  const agentRows = (agents.data ?? []) as Array<{ is_active: boolean }>;

  return {
    ok: true,
    data: {
      pendingFundis: fundiRows.filter((row) => row.status === "pending").length,
      approvedFundis: fundiRows.filter((row) => row.status === "approved").length,
      pendingProperties: propertyRows.filter((row) => !row.approved).length,
      approvedProperties: propertyRows.filter((row) => row.approved).length,
      newEnquiries: enquiries.count ?? 0,
      liveCatch: catchListings.count ?? 0,
      liveStatusReports: reports.count ?? 0,
      activeAgents: agentRows.filter((row) => row.is_active).length,
      auditEntries: audit.count ?? 0,
    },
  };
}
