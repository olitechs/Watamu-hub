import type { Metadata } from "next";
import Link from "next/link";

import { setFundiStatus } from "@/app/admin/actions";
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
import { listAdminFundis, type AdminFundi, type FundiFilter } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Fundis" };

function statusTone(status: AdminFundi["status"]): BadgeTone {
  if (status === "approved") return "green";
  if (status === "rejected") return "coral";
  return "sun";
}

const FILTERS: FundiFilter[] = ["pending", "approved", "rejected", "all"];

export default async function AdminFundisPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; updated?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const filter: FundiFilter = FILTERS.includes(params.status as FundiFilter)
    ? (params.status as FundiFilter)
    : "pending";
  const result = await listAdminFundis(filter);

  const tabs = [
    { href: "/admin/fundis", label: "Pending", active: filter === "pending" },
    {
      href: "/admin/fundis?status=approved",
      label: "Approved",
      active: filter === "approved",
    },
    {
      href: "/admin/fundis?status=rejected",
      label: "Rejected",
      active: filter === "rejected",
    },
    {
      href: "/admin/fundis?status=all",
      label: "All",
      active: filter === "all",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Fundis"
        description="Review applications before they appear in the public directory. Phones are visible only to admins."
      />

      <AdminTabs items={tabs} label="Fundi status" />

      {params.updated === "1" && (
        <AdminNotice>Fundi profile saved.</AdminNotice>
      )}

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No fundis in this view">
          {filter === "pending"
            ? "There are no pending applications right now."
            : "Try another status tab."}
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((fundi) => (
            <AdminCard key={fundi.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold text-night">
                      {fundi.name}
                    </h2>
                    <AdminBadge tone={statusTone(fundi.status)}>
                      {fundi.status}
                    </AdminBadge>
                    <AdminBadge tone="lagoon">{fundi.trade}</AdminBadge>
                  </div>
                  <p className="mt-2 text-sm text-night/70">{fundi.bio}</p>
                  <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/70 sm:grid-cols-2">
                    <div>
                      <dt className="inline font-semibold text-night/70">Areas: </dt>
                      <dd className="inline">{fundi.areas.join(", ") || "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Languages: </dt>
                      <dd className="inline">{fundi.languages.join(", ") || "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Phone: </dt>
                      <dd className="inline">{fundi.phone}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Submitted: </dt>
                      <dd className="inline">{formatDateTime(fundi.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Score: </dt>
                      <dd className="inline">{fundi.score}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Slug: </dt>
                      <dd className="inline">{fundi.slug}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[11rem] sm:flex-col">
                  {fundi.status !== "approved" && (
                    <AdminActionForm
                      action={setFundiStatus}
                      fields={{ id: fundi.id, status: "approved" }}
                      label="Approve"
                      pendingLabel="Approving…"
                      variant="approve"
                    />
                  )}
                  {fundi.status !== "rejected" && (
                    <AdminActionForm
                      action={setFundiStatus}
                      fields={{ id: fundi.id, status: "rejected" }}
                      label="Reject"
                      pendingLabel="Rejecting…"
                      variant="danger"
                      confirm={`Reject ${fundi.name}? They will not appear in the public directory.`}
                    />
                  )}
                  <Link
                    href={`/admin/fundis/${fundi.id}`}
                    className="inline-flex items-center justify-center rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
                  >
                    Edit
                  </Link>
                  {fundi.status === "approved" && (
                    <Link
                      href={`/fundis/${fundi.slug}`}
                      target="_blank"
                      className="px-1 text-xs font-semibold text-lagoon underline underline-offset-4"
                    >
                      View public page ↗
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
