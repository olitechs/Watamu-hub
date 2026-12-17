import type { Metadata } from "next";
import Link from "next/link";

import { setPropertyApproved } from "@/app/admin/actions";
import { AdminActionForm } from "@/components/admin/admin-action-form";
import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminNotice,
  AdminPageHeader,
  AdminTabs,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import {
  listAdminProperties,
  type AdminProperty,
  type PropertyFilter,
} from "@/lib/admin/data";
import { formatDateTime, formatKes, isExpired } from "@/lib/admin/format";

export const instant = false;

export const metadata: Metadata = { title: "Properties" };

const TYPE_LABELS: Record<AdminProperty["type"], string> = {
  villa: "Villa",
  house: "House",
  apartment: "Apartment",
  land: "Land",
};

const STATUS_LABELS: Record<AdminProperty["status"], string> = {
  "for-sale": "For sale",
  "for-rent": "For rent",
  "just-listed": "Just listed",
};

const FILTERS: PropertyFilter[] = ["pending", "approved", "all"];

function propertyFacts(property: AdminProperty): string {
  return [
    property.beds !== null ? `${property.beds} beds` : null,
    property.baths !== null ? `${property.baths} baths` : null,
    `${property.sizeSqm} sqm`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; updated?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const filter: PropertyFilter = FILTERS.includes(params.status as PropertyFilter)
    ? (params.status as PropertyFilter)
    : "pending";
  const result = await listAdminProperties(filter);

  const tabs = [
    { href: "/admin/properties", label: "Pending", active: filter === "pending" },
    {
      href: "/admin/properties?status=approved",
      label: "Approved",
      active: filter === "approved",
    },
    {
      href: "/admin/properties?status=all",
      label: "All",
      active: filter === "all",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Properties"
        description="Approve new listings before they show on /properties, reject anything that shouldn't be public, or fix listing details."
      />

      <AdminTabs items={tabs} label="Property status" />

      {params.updated === "1" && (
        <AdminNotice>Property saved.</AdminNotice>
      )}

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No properties in this view">
          {filter === "pending"
            ? "There are no listings waiting for approval."
            : "Try another status tab."}
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((property) => {
            const expired = isExpired(property.expiresAt);
            return (
              <AdminCard key={property.id}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-semibold text-night">
                        {property.title}
                      </h2>
                      <AdminBadge tone={property.approved ? "green" : "sun"}>
                        {property.approved ? "approved" : "pending"}
                      </AdminBadge>
                      {property.approved && expired && (
                        <AdminBadge tone="coral">expired</AdminBadge>
                      )}
                      <AdminBadge tone="lagoon">
                        {TYPE_LABELS[property.type]}
                      </AdminBadge>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-lagoon">
                      {formatKes(property.priceKes)}
                      {property.isMonthly ? " / month" : ""}
                    </p>
                    <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/70 sm:grid-cols-2">
                      <div>
                        <dt className="inline font-semibold text-night/70">Slug: </dt>
                        <dd className="inline">{property.slug}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Area: </dt>
                        <dd className="inline">{property.area}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Status: </dt>
                        <dd className="inline">{STATUS_LABELS[property.status]}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Facts: </dt>
                        <dd className="inline">{propertyFacts(property)}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Agent: </dt>
                        <dd className="inline">{property.agentName ?? "Unknown agent"}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Submitted: </dt>
                        <dd className="inline">{formatDateTime(property.createdAt)}</dd>
                      </div>
                      {property.expiresAt && (
                        <div>
                          <dt className="inline font-semibold text-night/70">Expires: </dt>
                          <dd className="inline">{formatDateTime(property.expiresAt)}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[11rem] sm:flex-col">
                    {!property.approved ? (
                      <AdminActionForm
                        action={setPropertyApproved}
                        fields={{ id: property.id, approved: "true" }}
                        label="Approve"
                        pendingLabel="Approving…"
                        variant="approve"
                      />
                    ) : (
                      <AdminActionForm
                        action={setPropertyApproved}
                        fields={{ id: property.id, approved: "false" }}
                        label="Reject"
                        pendingLabel="Rejecting…"
                        variant="danger"
                        confirm={`Reject "${property.title}"? It will be hidden from the public site.`}
                      />
                    )}
                    {!property.approved && (
                      <AdminActionForm
                        action={setPropertyApproved}
                        fields={{ id: property.id, approved: "false" }}
                        label="Reject"
                        pendingLabel="Rejecting…"
                        variant="danger"
                        confirm={`Reject "${property.title}"? It will stay hidden from the public site.`}
                      />
                    )}
                    <Link
                      href={`/admin/properties/${property.id}`}
                      className="inline-flex items-center justify-center rounded-full border border-night/15 px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
                    >
                      Edit
                    </Link>
                    {property.approved && !expired && (
                      <Link
                        href={`/properties/${property.slug}`}
                        target="_blank"
                        className="px-1 text-xs font-semibold text-lagoon underline underline-offset-4"
                      >
                        View public page ↗
                      </Link>
                    )}
                  </div>
                </div>
              </AdminCard>
            );
          })}
        </ul>
      )}
    </>
  );
}
