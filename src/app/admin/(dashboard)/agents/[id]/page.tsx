import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AgentEditForm } from "@/components/admin/agent-edit-form";
import {
  AdminBadge,
  AdminDataError,
  AdminPageHeader,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import { getAdminAgent } from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";
import { isUuid } from "@/lib/admin/schemas";

export const instant = false;

export const metadata: Metadata = { title: "Edit agent" };

export default async function AdminEditAgentPage({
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

  const result = await getAdminAgent(id);
  if (!result.ok) return <AdminDataError result={result} />;
  if (!result.data) notFound();
  const agent = result.data;

  return (
    <>
      <AdminPageHeader
        title={`Edit ${agent.name}`}
        description={`Added ${formatDateTime(agent.createdAt)}`}
      >
        <AdminBadge tone={agent.isActive ? "green" : "muted"}>
          {agent.isActive ? "active" : "inactive"}
        </AdminBadge>
        <Link
          href="/admin/agents"
          className="rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
        >
          ← Back to agents
        </Link>
      </AdminPageHeader>

      <AgentEditForm agent={agent} />
    </>
  );
}
