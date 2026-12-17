import type { Metadata } from "next";

import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminPageHeader,
  auditTone,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { listAuditLog } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Audit log" };

function detailText(details: Record<string, unknown>): string {
  return Object.entries(details)
    .map(([key, value]) => {
      const rendered =
        typeof value === "string"
          ? value
          : value === null || value === undefined
            ? "—"
            : JSON.stringify(value);
      return `${key}: ${rendered}`;
    })
    .join(" · ");
}

export default async function AdminAuditPage() {
  await requireAdminPage();
  const result = await listAuditLog(200);

  return (
    <>
      <AdminPageHeader
        title="Audit log"
        description="Every approval, rejection, edit and deletion made from /admin, newest first."
      />

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No admin activity yet">
          Approvals and edits will be recorded here.
        </AdminEmpty>
      ) : (
        <ul className="space-y-3">
          {result.data.map((entry) => {
            const details = detailText(entry.details);
            return (
              <AdminCard key={entry.id} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <AdminBadge tone={auditTone(entry.action)}>
                    {entry.action}
                  </AdminBadge>
                  <span className="text-sm font-semibold text-night">
                    {entry.actorEmail ?? "System"}
                  </span>
                  <span className="text-xs text-night/50">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-xs break-all text-night/55">
                  {entry.entityType} · {entry.entityId}
                </p>
                {details && (
                  <p className="mt-1 text-xs break-words text-night/65">
                    {details}
                  </p>
                )}
              </AdminCard>
            );
          })}
        </ul>
      )}
    </>
  );
}
