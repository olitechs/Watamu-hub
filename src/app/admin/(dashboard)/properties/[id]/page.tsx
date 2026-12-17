import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PropertyEditForm } from "@/components/admin/property-edit-form";
import {
  AdminBadge,
  AdminDataError,
  AdminPageHeader,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { getAdminProperty, listAdminAgents } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";
import { isUuid } from "@/lib/admin/schemas";

export const instant = false;

export const metadata: Metadata = { title: "Edit property" };

export default async function AdminEditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Read the dynamic param before the auth check: with Cache Components a
  // dynamic route's fallback prerender handles a param read cleanly, while a
  // redirect thrown before it bails out with "Render in Browser".
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await requireAdminPage();

  const [propertyResult, agentsResult] = await Promise.all([
    getAdminProperty(id),
    listAdminAgents(),
  ]);
  if (!propertyResult.ok) return <AdminDataError result={propertyResult} />;
  if (!agentsResult.ok) return <AdminDataError result={agentsResult} />;
  if (!propertyResult.data) notFound();
  const property = propertyResult.data;

  return (
    <>
      <AdminPageHeader
        title={`Edit ${property.title}`}
        description={`Submitted ${formatDateTime(property.createdAt)} · agent ${property.agentName ?? "unknown"}`}
      >
        <AdminBadge tone={property.approved ? "green" : "sun"}>
          {property.approved ? "approved" : "pending"}
        </AdminBadge>
        <Link
          href="/admin/properties"
          className="rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
        >
          ← Back to properties
        </Link>
      </AdminPageHeader>

      <PropertyEditForm
        property={property}
        agents={agentsResult.data.map((agent) => ({
          id: agent.id,
          name: agent.name,
          isActive: agent.isActive,
        }))}
      />
    </>
  );
}
