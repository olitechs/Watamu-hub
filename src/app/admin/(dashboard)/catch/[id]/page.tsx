import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatchEditForm } from "@/components/admin/catch-edit-form";
import {
  AdminBadge,
  AdminDataError,
  AdminPageHeader,
  type BadgeTone,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { getAdminCatchListing } from "@/lib/admin/data";
import { formatDateTime, formatKes } from "@/lib/admin/format";
import { isUuid } from "@/lib/admin/schemas";

export const instant = false;

export const metadata: Metadata = { title: "Edit catch listing" };

function statusTone(status: string): BadgeTone {
  if (status === "approved") return "green";
  if (status === "rejected") return "coral";
  return "sun";
}

export default async function AdminEditCatchPage({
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

  const result = await getAdminCatchListing(id);
  if (!result.ok) return <AdminDataError result={result} />;
  if (!result.data) notFound();
  const listing = result.data;

  return (
    <>
      <AdminPageHeader
        title={`Edit ${listing.species} listing`}
        description={`Posted ${formatDateTime(listing.createdAt)} · ${formatKes(listing.pricePerKg)}/kg`}
      >
        <AdminBadge tone={statusTone(listing.status)}>{listing.status}</AdminBadge>
        {listing.expired && <AdminBadge tone="coral">expired</AdminBadge>}
        <Link
          href="/admin/catch"
          className="rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
        >
          ← Back to catch
        </Link>
      </AdminPageHeader>

      <CatchEditForm listing={listing} />
    </>
  );
}
