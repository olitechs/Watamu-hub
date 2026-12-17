import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FundiEditForm } from "@/components/admin/fundi-edit-form";
import {
  AdminBadge,
  AdminDataError,
  AdminPageHeader,
  type BadgeTone,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { getAdminFundi } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";
import { isUuid } from "@/lib/admin/schemas";

export const instant = false;

export const metadata: Metadata = { title: "Edit fundi" };

function statusTone(status: string): BadgeTone {
  if (status === "approved") return "green";
  if (status === "rejected") return "coral";
  return "sun";
}

export default async function AdminEditFundiPage({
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

  const result = await getAdminFundi(id);
  if (!result.ok) return <AdminDataError result={result} />;
  if (!result.data) notFound();
  const fundi = result.data;

  return (
    <>
      <AdminPageHeader
        title={`Edit ${fundi.name}`}
        description={`Submitted ${formatDateTime(fundi.createdAt)} · slug ${fundi.slug}`}
      >
        <AdminBadge tone={statusTone(fundi.status)}>{fundi.status}</AdminBadge>
        <Link
          href="/admin/fundis"
          className="rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
        >
          ← Back to fundis
        </Link>
      </AdminPageHeader>

      <FundiEditForm fundi={fundi} />
    </>
  );
}
