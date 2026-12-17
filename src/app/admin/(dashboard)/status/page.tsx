import type { Metadata } from "next";
import Link from "next/link";

import { deleteStatusReport } from "@/app/admin/actions";
import { AdminActionForm } from "@/components/admin/admin-action-form";
import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminPageHeader,
  type BadgeTone,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { listAdminStatusReports, type AdminStatusReport } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Status reports" };

const UTILITY_LABELS: Record<AdminStatusReport["utility"], string> = {
  water: "Water",
  power: "Power",
  gas: "Gas",
};

function utilityTone(utility: AdminStatusReport["utility"]): BadgeTone {
  if (utility === "water") return "lagoon";
  if (utility === "power") return "sun";
  return "coral";
}

export default async function AdminStatusPage() {
  await requireAdminPage();
  const result = await listAdminStatusReports();

  return (
    <>
      <AdminPageHeader
        title="Status reports"
        description="Outage and restored-supply reports from the public Status Board. Reports expire automatically; delete anything spammy or wrong."
      >
        <Link
          href="/status"
          target="_blank"
          className="rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
        >
          View public board ↗
        </Link>
      </AdminPageHeader>

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No status reports">
          Reports submitted on /status appear here until they expire.
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((report) => (
            <AdminCard key={report.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-semibold text-night">
                      {UTILITY_LABELS[report.utility]} · {report.area}
                    </h2>
                    <AdminBadge tone={utilityTone(report.utility)}>
                      {UTILITY_LABELS[report.utility]}
                    </AdminBadge>
                    <AdminBadge tone={report.status === "restored" ? "green" : "coral"}>
                      {report.status === "restored" ? "back on" : "outage"}
                    </AdminBadge>
                    {report.expired && <AdminBadge tone="muted">expired</AdminBadge>}
                  </div>
                  {report.note && (
                    <p className="mt-2 text-sm text-night/70">{report.note}</p>
                  )}
                  <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/60 sm:grid-cols-2">
                    <div>
                      <dt className="inline font-semibold text-night/70">Phone: </dt>
                      <dd className="inline">{report.phone ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Source: </dt>
                      <dd className="inline">{report.source}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Submitted: </dt>
                      <dd className="inline">{formatDateTime(report.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-night/70">Expires: </dt>
                      <dd className="inline">{formatDateTime(report.expiresAt)}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[11rem] sm:flex-col">
                  <AdminActionForm
                    action={deleteStatusReport}
                    fields={{ id: report.id }}
                    label="Delete"
                    pendingLabel="Deleting…"
                    variant="danger"
                    confirm={`Delete this ${UTILITY_LABELS[report.utility].toLowerCase()} report for ${report.area}? This cannot be undone.`}
                  />
                </div>
              </div>
            </AdminCard>
          ))}
        </ul>
      )}
    </>
  );
}
