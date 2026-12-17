"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdminAction, type AdminUser } from "@/lib/admin/dal";
import {
  adminAgentSchema,
  adminCatchSchema,
  adminFundiSchema,
  adminPropertySchema,
  isUuid,
  splitCsv,
} from "@/lib/admin/schemas";
import { normaliseKenyanPhone } from "@/lib/phone";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Admin server actions.
 *
 * Security model (Next.js docs: Server Actions are POSTs to the page route,
 * so the Proxy's optimistic check is not enough):
 *  1. Every action starts with `requireAdminAction()`, a secure DAL check of
 *     Supabase Auth + `profiles.role = 'admin'`. No admin → error result.
 *  2. Only after that check passes is the service-role client created.
 *  3. Every mutation is written to `audit_log` with the acting admin.
 */

export interface AdminActionResult {
  ok: boolean;
  message?: string;
  errors?: Record<string, string[]>;
  /** Submitted values returned on validation errors so the form keeps them. */
  values?: Record<string, string>;
}

const MODERATION_STATUSES = ["pending", "approved", "rejected"] as const;

function str(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/** Echo submitted string fields back to the form (checkboxes always included). */
function formValues(formData: FormData, checkboxKeys: string[] = []): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !(key in values)) values[key] = value;
  }
  for (const key of checkboxKeys) {
    const raw = formData.get(key);
    values[key] =
      raw === "on" || raw === "true" || raw === "1" ? "on" : "";
  }
  return values;
}

function zodErrors(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

function validationFailure(
  error: { issues: Array<{ path: PropertyKey[]; message: string }> },
  values: Record<string, string>,
  message = "Please check the highlighted fields.",
): AdminActionResult {
  return { ok: false, message, errors: zodErrors(error), values };
}

function logError(context: string, error: { code?: string; message?: string; details?: string; hint?: string }) {
  console.error(
    `[admin/actions] ${context}`,
    JSON.stringify({
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    }),
  );
}

function dbFailure(context: string, error: { code?: string; message?: string; details?: string; hint?: string }): AdminActionResult {
  logError(context, error);
  return {
    ok: false,
    message: "That change couldn't be saved just now. Please try again.",
  };
}

type Authorized =
  | { ok: true; actor: AdminUser; admin: SupabaseClient }
  | { ok: false; result: AdminActionResult };

async function authorizeAction(): Promise<Authorized> {
  const actor = await requireAdminAction();
  if (!actor) {
    return {
      ok: false,
      result: { ok: false, message: "You must be signed in as an admin to do that." },
    };
  }
  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      result: {
        ok: false,
        message: "Supabase is not configured, so nothing was saved.",
      },
    };
  }
  return { ok: true, actor, admin };
}

async function writeAudit(
  admin: SupabaseClient,
  actor: AdminUser,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  const { error } = await admin.from("audit_log").insert({
    actor_id: actor.id,
    actor_email: actor.email,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
  if (error) {
    // The audit write is best-effort after the main mutation succeeded.
    logError("audit_log insert failed", error);
  }
}

function revalidateSection(
  tags: string[],
  layoutPaths: string[],
  pagePaths: string[],
): void {
  for (const tag of tags) revalidateTag(tag, "max");
  for (const path of layoutPaths) revalidatePath(path, "layout");
  for (const path of pagePaths) revalidatePath(path);
}

// ---------------------------------------------------------------------------
// Fundis
// ---------------------------------------------------------------------------

export async function setFundiStatus(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!isUuid(id)) return { ok: false, message: "Invalid fundi id." };
  if (status !== "approved" && status !== "rejected") {
    return { ok: false, message: "Unknown action." };
  }

  const { data: existingData, error: fetchError } = await admin
    .from("fundis")
    .select("id, slug, name, status")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("fundi status lookup failed", fetchError);
  const existing = existingData as
    | { id: string; slug: string; name: string; status: string }
    | null;
  if (!existing) return { ok: false, message: "That fundi no longer exists." };

  const { error: updateError } = await admin
    .from("fundis")
    .update({ status })
    .eq("id", id);
  if (updateError) return dbFailure("fundi status update failed", updateError);

  await writeAudit(
    admin,
    actor,
    status === "approved" ? "fundi.approved" : "fundi.rejected",
    "fundi",
    id,
    {
      name: existing.name,
      slug: existing.slug,
      previousStatus: existing.status,
    },
  );

  revalidateSection(["fundis"], ["/fundis"], [
    "/",
    "/admin",
    "/admin/fundis",
    `/admin/fundis/${id}`,
  ]);

  return {
    ok: true,
    message: status === "approved" ? "Fundi approved and live." : "Fundi rejected.",
  };
}

export async function updateFundi(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const values = formValues(formData);
  if (!isUuid(id)) return { ok: false, message: "Invalid fundi id.", values };

  const parsed = adminFundiSchema.safeParse({
    name: str(formData, "name"),
    trade: str(formData, "trade"),
    areas: str(formData, "areas"),
    languages: str(formData, "languages"),
    bio: str(formData, "bio"),
    phone: str(formData, "phone"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const phone = normaliseKenyanPhone(parsed.data.phone);
  if (!phone) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { phone: ["Enter a Kenyan number, e.g. 0712 345 678"] },
      values,
    };
  }
  const areas = splitCsv(parsed.data.areas);
  const languages = splitCsv(parsed.data.languages);
  if (areas.length === 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { areas: ["Add at least one area"] },
      values,
    };
  }

  const { data: existingData, error: fetchError } = await admin
    .from("fundis")
    .select("id, name, slug")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("fundi lookup failed", fetchError);
  const existing = existingData as { id: string; name: string; slug: string } | null;
  if (!existing) return { ok: false, message: "That fundi no longer exists.", values };

  const { error: updateError } = await admin
    .from("fundis")
    .update({
      name: parsed.data.name,
      trade: parsed.data.trade,
      areas,
      languages,
      bio: parsed.data.bio,
      phone,
    })
    .eq("id", id);
  if (updateError) return dbFailure("fundi update failed", updateError);

  await writeAudit(admin, actor, "fundi.edited", "fundi", id, {
    name: parsed.data.name,
    trade: parsed.data.trade,
    slug: existing.slug,
  });

  revalidateSection(["fundis"], ["/fundis"], [
    "/",
    "/admin",
    "/admin/fundis",
    `/admin/fundis/${id}`,
  ]);

  redirect("/admin/fundis?updated=1");
}

// ---------------------------------------------------------------------------
// Catch listings
// ---------------------------------------------------------------------------

export async function setCatchStatus(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const rawStatus = str(formData, "status");
  if (!isUuid(id)) return { ok: false, message: "Invalid listing id." };
  if (!(MODERATION_STATUSES as readonly string[]).includes(rawStatus)) {
    return { ok: false, message: "Unknown action." };
  }
  const status = rawStatus as (typeof MODERATION_STATUSES)[number];

  const { data: existingData, error: fetchError } = await admin
    .from("catch_listings")
    .select("id, seller_name, species, status, expires_at")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("catch listing lookup failed", fetchError);
  const existing = existingData as
    | {
        id: string;
        seller_name: string;
        species: string;
        status: string;
        expires_at: string;
      }
    | null;
  if (!existing) return { ok: false, message: "That listing no longer exists." };

  const { error: updateError } = await admin
    .from("catch_listings")
    .update({ status })
    .eq("id", id);
  if (updateError) return dbFailure("catch listing status update failed", updateError);

  const auditAction =
    status === "approved"
      ? "catch.approved"
      : status === "rejected"
        ? "catch.rejected"
        : "catch.status_changed";

  await writeAudit(admin, actor, auditAction, "catch_listing", id, {
    sellerName: existing.seller_name,
    species: existing.species,
    previousStatus: existing.status,
    expiresAt: existing.expires_at,
  });

  revalidateSection(["catch-listings"], [], [
    "/catch",
    "/",
    "/admin",
    "/admin/catch",
    `/admin/catch/${id}`,
  ]);

  return {
    ok: true,
    message:
      status === "approved"
        ? "Listing approved and live."
        : status === "rejected"
          ? "Listing rejected."
          : "Listing set back to pending.",
  };
}

export async function updateCatch(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const values = formValues(formData, ["renewFor24h"]);
  if (!isUuid(id)) return { ok: false, message: "Invalid listing id.", values };

  const parsed = adminCatchSchema.safeParse({
    sellerName: str(formData, "sellerName"),
    phone: str(formData, "phone"),
    species: str(formData, "species"),
    pricePerKg: str(formData, "pricePerKg"),
    quantityKg: str(formData, "quantityKg"),
    landingSite: str(formData, "landingSite"),
    status: str(formData, "status"),
    renewFor24h: str(formData, "renewFor24h"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const phone = normaliseKenyanPhone(parsed.data.phone);
  if (!phone) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { phone: ["Enter a Kenyan number, e.g. 0712 345 678"] },
      values,
    };
  }
  const quantityKg = Math.round(parsed.data.quantityKg * 100) / 100;
  if (quantityKg <= 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { quantityKg: ["Quantity must be at least 0.01 kg"] },
      values,
    };
  }

  const { data: existingData, error: fetchError } = await admin
    .from("catch_listings")
    .select("id, seller_name, species")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("catch listing lookup failed", fetchError);
  const existing = existingData as
    | { id: string; seller_name: string; species: string }
    | null;
  if (!existing) return { ok: false, message: "That listing no longer exists.", values };

  const renewedExpiry = parsed.data.renewFor24h
    ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    : null;

  const { error: updateError } = await admin
    .from("catch_listings")
    .update({
      seller_name: parsed.data.sellerName,
      phone,
      species: parsed.data.species,
      price_per_kg: parsed.data.pricePerKg,
      quantity_kg: quantityKg,
      landing_site: parsed.data.landingSite,
      status: parsed.data.status,
      ...(renewedExpiry ? { expires_at: renewedExpiry } : {}),
    })
    .eq("id", id);
  if (updateError) return dbFailure("catch listing update failed", updateError);

  await writeAudit(admin, actor, "catch.edited", "catch_listing", id, {
    sellerName: parsed.data.sellerName,
    species: parsed.data.species,
    status: parsed.data.status,
    renewedFor24h: parsed.data.renewFor24h,
  });

  revalidateSection(["catch-listings"], [], [
    "/catch",
    "/",
    "/admin",
    "/admin/catch",
    `/admin/catch/${id}`,
  ]);

  redirect("/admin/catch?updated=1");
}

// ---------------------------------------------------------------------------
// Properties
// ---------------------------------------------------------------------------

export async function setPropertyApproved(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const approvedRaw = str(formData, "approved");
  if (!isUuid(id)) return { ok: false, message: "Invalid property id." };
  if (approvedRaw !== "true" && approvedRaw !== "false") {
    return { ok: false, message: "Unknown action." };
  }
  const approved = approvedRaw === "true";

  const { data: existingData, error: fetchError } = await admin
    .from("properties")
    .select("id, title, slug, approved")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("property lookup failed", fetchError);
  const existing = existingData as
    | { id: string; title: string; slug: string; approved: boolean }
    | null;
  if (!existing) return { ok: false, message: "That property no longer exists." };

  const { error: updateError } = await admin
    .from("properties")
    .update({ approved })
    .eq("id", id);
  if (updateError) return dbFailure("property approval update failed", updateError);

  await writeAudit(
    admin,
    actor,
    approved ? "property.approved" : "property.rejected",
    "property",
    id,
    { title: existing.title, slug: existing.slug },
  );

  revalidateSection(["properties"], ["/properties"], [
    "/",
    "/admin",
    "/admin/properties",
    `/admin/properties/${id}`,
  ]);

  return {
    ok: true,
    message: approved ? "Property approved and live." : "Property rejected.",
  };
}

export async function updateProperty(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const values = formValues(formData, ["isMonthly", "hasVirtualTour", "approved"]);
  if (!isUuid(id)) return { ok: false, message: "Invalid property id.", values };

  const parsed = adminPropertySchema.safeParse({
    title: str(formData, "title"),
    slug: str(formData, "slug"),
    area: str(formData, "area"),
    type: str(formData, "type"),
    status: str(formData, "status"),
    priceKes: str(formData, "priceKes"),
    isMonthly: str(formData, "isMonthly"),
    beds: str(formData, "beds"),
    baths: str(formData, "baths"),
    sizeSqm: str(formData, "sizeSqm"),
    features: str(formData, "features"),
    description: str(formData, "description"),
    hasVirtualTour: str(formData, "hasVirtualTour"),
    agentId: str(formData, "agentId"),
    imageSrc: str(formData, "imageSrc"),
    imageAlt: str(formData, "imageAlt"),
    imageWidth: str(formData, "imageWidth"),
    imageHeight: str(formData, "imageHeight"),
    approved: str(formData, "approved"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const features = splitCsv(parsed.data.features);

  const [existingRes, agentRes] = await Promise.all([
    admin.from("properties").select("id, title, slug").eq("id", id).maybeSingle(),
    admin.from("agents").select("id").eq("id", parsed.data.agentId).maybeSingle(),
  ]);
  if (existingRes.error) return dbFailure("property lookup failed", existingRes.error);
  if (agentRes.error) return dbFailure("agent lookup failed", agentRes.error);

  const existing = existingRes.data as { id: string; title: string; slug: string } | null;
  if (!existing) return { ok: false, message: "That property no longer exists.", values };
  if (!agentRes.data) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { agentId: ["Choose a valid agent."] },
      values,
    };
  }

  const { error: updateError } = await admin
    .from("properties")
    .update({
      title: parsed.data.title,
      slug: parsed.data.slug,
      area: parsed.data.area,
      type: parsed.data.type,
      status: parsed.data.status,
      price_kes: parsed.data.priceKes,
      is_monthly: parsed.data.isMonthly,
      beds: parsed.data.beds,
      baths: parsed.data.baths,
      size_sqm: parsed.data.sizeSqm,
      features,
      description: parsed.data.description,
      has_virtual_tour: parsed.data.hasVirtualTour,
      agent_id: parsed.data.agentId,
      image_src: parsed.data.imageSrc,
      image_alt: parsed.data.imageAlt,
      image_width: parsed.data.imageWidth,
      image_height: parsed.data.imageHeight,
      approved: parsed.data.approved,
    })
    .eq("id", id);

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        ok: false,
        message: "Please check the highlighted fields.",
        errors: { slug: ["That slug is already used by another listing."] },
        values,
      };
    }
    return dbFailure("property update failed", updateError);
  }

  await writeAudit(admin, actor, "property.edited", "property", id, {
    title: parsed.data.title,
    slug: parsed.data.slug,
    approved: parsed.data.approved,
    previousSlug: existing.slug,
  });

  revalidateSection(["properties"], ["/properties"], [
    "/",
    "/admin",
    "/admin/properties",
    `/admin/properties/${id}`,
  ]);

  redirect("/admin/properties?updated=1");
}

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export async function setAgentActive(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const activeRaw = str(formData, "active");
  if (!isUuid(id)) return { ok: false, message: "Invalid agent id." };
  if (activeRaw !== "true" && activeRaw !== "false") {
    return { ok: false, message: "Unknown action." };
  }
  const active = activeRaw === "true";

  const { data: existingData, error: fetchError } = await admin
    .from("agents")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("agent lookup failed", fetchError);
  const existing = existingData as { id: string; name: string } | null;
  if (!existing) return { ok: false, message: "That agent no longer exists." };

  const { error: updateError } = await admin
    .from("agents")
    .update({ is_active: active })
    .eq("id", id);
  if (updateError) return dbFailure("agent active update failed", updateError);

  await writeAudit(
    admin,
    actor,
    active ? "agent.activated" : "agent.deactivated",
    "agent",
    id,
    { name: existing.name },
  );

  revalidateSection(["agents", "properties"], ["/properties"], [
    "/",
    "/admin",
    "/admin/agents",
    `/admin/agents/${id}`,
  ]);

  return {
    ok: true,
    message: active ? "Agent activated." : "Agent deactivated.",
  };
}

export async function updateAgent(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  const values = formValues(formData, ["isActive"]);
  if (!isUuid(id)) return { ok: false, message: "Invalid agent id.", values };

  const parsed = adminAgentSchema.safeParse({
    name: str(formData, "name"),
    initials: str(formData, "initials"),
    role: str(formData, "role"),
    languages: str(formData, "languages"),
    areas: str(formData, "areas"),
    blurb: str(formData, "blurb"),
    whatsappNumber: str(formData, "whatsappNumber"),
    isActive: str(formData, "isActive"),
  });
  if (!parsed.success) return validationFailure(parsed.error, values);

  const normalisedPhone = normaliseKenyanPhone(parsed.data.whatsappNumber);
  if (!normalisedPhone) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { whatsappNumber: ["Enter a Kenyan number, e.g. 0712 345 678"] },
      values,
    };
  }
  // agents.whatsapp_number stores digits only (2547…), no leading '+'.
  const whatsappNumber = normalisedPhone.replace(/\D/g, "");
  const languages = splitCsv(parsed.data.languages);
  const areas = splitCsv(parsed.data.areas);
  if (areas.length === 0) {
    return {
      ok: false,
      message: "Please check the highlighted fields.",
      errors: { areas: ["Add at least one area"] },
      values,
    };
  }

  const { data: existingData, error: fetchError } = await admin
    .from("agents")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("agent lookup failed", fetchError);
  const existing = existingData as { id: string; name: string } | null;
  if (!existing) return { ok: false, message: "That agent no longer exists.", values };

  const { error: updateError } = await admin
    .from("agents")
    .update({
      name: parsed.data.name,
      initials: parsed.data.initials,
      role: parsed.data.role,
      languages,
      areas,
      blurb: parsed.data.blurb,
      whatsapp_number: whatsappNumber,
      is_active: parsed.data.isActive,
    })
    .eq("id", id);
  if (updateError) return dbFailure("agent update failed", updateError);

  await writeAudit(admin, actor, "agent.edited", "agent", id, {
    name: parsed.data.name,
    isActive: parsed.data.isActive,
  });

  revalidateSection(["agents", "properties"], ["/properties"], [
    "/",
    "/admin",
    "/admin/agents",
    `/admin/agents/${id}`,
  ]);

  redirect("/admin/agents?updated=1");
}

// ---------------------------------------------------------------------------
// Status reports
// ---------------------------------------------------------------------------

export async function deleteStatusReport(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  if (!isUuid(id)) return { ok: false, message: "Invalid report id." };

  const { data: existingData, error: fetchError } = await admin
    .from("status_reports")
    .select("id, utility, area")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("status report lookup failed", fetchError);
  const existing = existingData as
    | { id: string; utility: string; area: string }
    | null;
  if (!existing) return { ok: false, message: "That report no longer exists." };

  const { error: deleteError } = await admin
    .from("status_reports")
    .delete()
    .eq("id", id);
  if (deleteError) return dbFailure("status report delete failed", deleteError);

  await writeAudit(admin, actor, "status_report.deleted", "status_report", id, {
    utility: existing.utility,
    area: existing.area,
  });

  revalidateSection(["status-reports"], [], ["/status", "/admin", "/admin/status"]);

  return { ok: true, message: "Report deleted." };
}

// ---------------------------------------------------------------------------
// Property enquiries
// ---------------------------------------------------------------------------

export async function markEnquiryContacted(
  _prev: AdminActionResult | null,
  formData: FormData,
): Promise<AdminActionResult> {
  const auth = await authorizeAction();
  if (!auth.ok) return auth.result;
  const { admin, actor } = auth;

  const id = str(formData, "id");
  if (!isUuid(id)) return { ok: false, message: "Invalid enquiry id." };

  const { data: existingData, error: fetchError } = await admin
    .from("property_enquiries")
    .select("id, name, property_slug, contacted_at")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return dbFailure("enquiry lookup failed", fetchError);
  const existing = existingData as
    | {
        id: string;
        name: string;
        property_slug: string | null;
        contacted_at: string | null;
      }
    | null;
  if (!existing) return { ok: false, message: "That enquiry no longer exists." };
  if (existing.contacted_at) {
    return { ok: true, message: "Already marked as contacted." };
  }

  const contactedAt = new Date().toISOString();
  const { error: updateError } = await admin
    .from("property_enquiries")
    .update({ contacted_at: contactedAt })
    .eq("id", id);
  if (updateError) return dbFailure("enquiry update failed", updateError);

  await writeAudit(admin, actor, "enquiry.contacted", "enquiry", id, {
    name: existing.name,
    propertySlug: existing.property_slug,
  });

  revalidateSection([], [], ["/admin", "/admin/enquiries"]);

  return { ok: true, message: "Marked as contacted." };
}
