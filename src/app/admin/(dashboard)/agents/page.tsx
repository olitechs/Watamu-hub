import type { Metadata } from "next";
import Link from "next/link";

import { setAgentActive } from "@/app/admin/actions";
import { AdminActionForm } from "@/components/admin/admin-action-form";
import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { listAdminAgents } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Agents" };

export default async function AdminAgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const result = await listAdminAgents();

  return (
    <>
      <AdminPageHeader
        title="Agents"
        description="Activate, deactivate or edit the listing agents shown on /properties."
      />

      {params.updated === "1" && <AdminNotice>Agent saved.</AdminNotice>}

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No agents yet">
          Run supabase/seed.sql or add an agent to the agents table.
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((agent) => (
            <AdminCard key={agent.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    aria-hidden
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-lagoon/10 font-heading text-sm font-semibold text-lagoon"
                  >
                    {agent.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-semibold text-night">
                        {agent.name}
                      </h2>
                      <AdminBadge tone={agent.isActive ? "green" : "muted"}>
                        {agent.isActive ? "active" : "inactive"}
                      </AdminBadge>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-lagoon">
                      {agent.role}
                    </p>
                    <p className="mt-2 text-sm text-night/70">{agent.blurb}</p>
                    <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/60 sm:grid-cols-2">
                      <div>
                        <dt className="inline font-semibold text-night/70">Areas: </dt>
                        <dd className="inline">{agent.areas.join(", ") || "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Languages: </dt>
                        <dd className="inline">{agent.languages.join(", ") || "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">WhatsApp: </dt>
                        <dd className="inline">{agent.whatsappNumber}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Added: </dt>
                        <dd className="inline">{formatDateTime(agent.createdAt)}</dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[11rem] sm:flex-col">
                  {agent.isActive ? (
                    <AdminActionForm
                      action={setAgentActive}
                      fields={{ id: agent.id, active: "false" }}
                      label="Deactivate"
                      pendingLabel="Deactivating…"
                      variant="danger"
                      confirm={`Deactivate ${agent.name}? They will be hidden from /properties.`}
                    />
                  ) : (
                    <AdminActionForm
                      action={setAgentActive}
                      fields={{ id: agent.id, active: "true" }}
                      label="Activate"
                      pendingLabel="Activating…"
                      variant="approve"
                    />
                  )}
                  <Link
                    href={`/admin/agents/${agent.id}`}
                    className="inline-flex items-center justify-center rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            </AdminCard>
          ))}
        </ul>
      )}
    </>
  );
}
