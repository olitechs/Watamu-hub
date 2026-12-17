import type { Metadata } from "next";
import Link from "next/link";

import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminPageHeader,
  auditTone,
} from "@/components/admin/ui";
import { getAdminCounts, listAuditLog } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";
import { requireAdminPage } from "@/lib/admin/dal";

export const instant = false;

export const metadata: Metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdminPage();

  const [countsResult, auditResult] = await Promise.all([
    getAdminCounts(),
    listAuditLog(8),
  ]);

  if (!countsResult.ok) return <AdminDataError result={countsResult} />;
  const counts = countsResult.data;

  const cards = [
    {
      label: "Pending fundis",
      value: counts.pendingFundis,
      href: "/admin/fundis",
      hint: `${counts.approvedFundis} approved`,
      highlight: counts.pendingFundis > 0,
    },
    {
      label: "Pending properties",
      value: counts.pendingProperties,
      href: "/admin/properties",
      hint: `${counts.approvedProperties} approved`,
      highlight: counts.pendingProperties > 0,
    },
    {
      label: "New enquiries",
      value: counts.newEnquiries,
      href: "/admin/enquiries",
      hint: "Not yet contacted",
      highlight: counts.newEnquiries > 0,
    },
    {
      label: "Live catch listings",
      value: counts.liveCatch,
      href: "/admin/catch",
      hint: "Approved & not expired",
      highlight: false,
    },
    {
      label: "Live status reports",
      value: counts.liveStatusReports,
      href: "/admin/status",
      hint: "Not expired yet",
      highlight: false,
    },
    {
      label: "Active agents",
      value: counts.activeAgents,
      href: "/admin/agents",
      hint: "Shown on /properties",
      highlight: false,
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Overview"
        description="What needs your attention across Watamu Hub."
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li key={card.href}>
            <Link
              href={card.href}
              className="flex h-full flex-col rounded-2xl border border-night/8 bg-white p-5 shadow-[0_4px_20px_rgb(11_42_60/0.04)] transition-colors hover:border-lagoon/40"
            >
              <span className="text-sm font-semibold text-night/65">
                {card.label}
              </span>
              <span
                className={`mt-2 font-heading text-4xl font-semibold ${
                  card.highlight ? "text-coral" : "text-night"
                }`}
              >
                {card.value}
              </span>
              <span className="mt-1 text-xs text-night/70">{card.hint}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-semibold text-night">
            Recent admin activity
          </h2>
          <Link
            href="/admin/audit"
            className="text-sm font-semibold text-lagoon underline underline-offset-4"
          >
            Full audit log
          </Link>
        </div>

        {!auditResult.ok ? (
          <AdminDataError result={auditResult} />
        ) : auditResult.data.length === 0 ? (
          <AdminEmpty title="No admin activity yet">
            Approvals, rejections, edits and deletions are recorded here.
          </AdminEmpty>
        ) : (
          <ul className="space-y-2">
            {auditResult.data.map((entry) => (
              <AdminCard key={entry.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <AdminBadge tone={auditTone(entry.action)}>
                    {entry.action}
                  </AdminBadge>
                  <span className="text-sm text-night">
                    {entry.actorEmail ?? "System"}
                  </span>
                  <span className="text-xs text-night/70">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs break-all text-night/70">
                  {entry.entityType} · {entry.entityId}
                </p>
              </AdminCard>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
