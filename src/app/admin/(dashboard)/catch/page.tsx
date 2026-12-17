import type { Metadata } from "next";
import Link from "next/link";

import { setCatchStatus } from "@/app/admin/actions";
import { AdminActionForm } from "@/components/admin/admin-action-form";
import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminTabs,
  type BadgeTone,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import {
  listAdminCatchListings,
  type AdminCatchListing,
  type CatchFilter,
} from "@/lib/admin/data";
import { formatDateTime, formatKes } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Catch listings" };

function statusTone(status: AdminCatchListing["status"]): BadgeTone {
  if (status === "approved") return "green";
  if (status === "rejected") return "coral";
  return "sun";
}

function formatQuantity(quantityKg: number): string {
  return Number.isInteger(quantityKg)
    ? String(quantityKg)
    : quantityKg.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

const FILTERS: CatchFilter[] = ["approved", "pending", "rejected", "all"];

export default async function AdminCatchPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; updated?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const filter: CatchFilter = FILTERS.includes(params.status as CatchFilter)
    ? (params.status as CatchFilter)
    : "approved";
  const result = await listAdminCatchListings(filter);

  const tabs = [
    {
      href: "/admin/catch",
      label: "Approved",
      active: filter === "approved",
    },
    {
      href: "/admin/catch?status=pending",
      label: "Pending",
      active: filter === "pending",
    },
    {
      href: "/admin/catch?status=rejected",
      label: "Rejected",
      active: filter === "rejected",
    },
    {
      href: "/admin/catch?status=all",
      label: "All",
      active: filter === "all",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Catch listings"
        description="Submissions are auto-approved for 24 hours. Reject anything that breaks the rules or correct a listing."
      />

      <AdminTabs items={tabs} label="Catch status" />

      {params.updated === "1" && (
        <AdminNotice>Catch listing saved.</AdminNotice>
      )}

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No catch listings in this view">
          New posts appear here as soon as someone submits the form on /catch.
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((listing) => (
            <AdminCard key={listing.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold text-night">
                      {listing.species}
                    </h2>
                    <AdminBadge tone={statusTone(listing.status)}>
                      {listing.status}
                    </AdminBadge>
                    {listing.expired && <AdminBadge tone="coral">expired</AdminBadge>}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-lagoon">
                    {formatKes(listing.pricePerKg)}/kg ·{" "}
                    {formatQuantity(listing.quantityKg)} kg available
                  </p>
                  <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/60 sm:grid-cols-2">
                    <div>
                      <dt className="inline font-semibold text-night/70">Seller: </dt>
                      <dd className="inline">{listing.sellerName}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Phone: </dt>
                      <dd className="inline">{listing.phone}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Landing site: </dt>
                      <dd className="inline">{listing.landingSite}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Posted: </dt>
                      <dd className="inline">{formatDateTime(listing.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Expires: </dt>
                      <dd className="inline">{formatDateTime(listing.expiresAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Photo: </dt>
                      <dd className="inline">
                        {listing.photoPath ? "uploaded" : "none"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[11rem] sm:flex-col">
                  {listing.status !== "approved" && (
                    <AdminActionForm
                      action={setCatchStatus}
                      fields={{ id: listing.id, status: "approved" }}
                      label="Approve"
                      pendingLabel="Approving…"
                      variant="approve"
                    />
                  )}
                  {listing.status !== "rejected" && (
                    <AdminActionForm
                      action={setCatchStatus}
                      fields={{ id: listing.id, status: "rejected" }}
                      label="Reject"
                      pendingLabel="Rejecting…"
                      variant="danger"
                      confirm={`Reject this ${listing.species} listing? It will disappear from the public board.`}
                    />
                  )}
                  <Link
                    href={`/admin/catch/${listing.id}`}
                    className="inline-flex items-center justify-center rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
                  >
                    Edit
                  </Link>
                  {listing.status === "approved" && !listing.expired && (
                    <Link
                      href="/catch"
                      target="_blank"
                      className="px-1 text-xs font-semibold text-lagoon underline underline-offset-4"
                    >
                      View public board ↗
                    </Link>
                  )}
                </div>
              </div>
            </AdminCard>
          ))}
        </ul>
      )}
    </>
  );
}
