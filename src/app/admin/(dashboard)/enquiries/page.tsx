import type { Metadata } from "next";

import { markEnquiryContacted } from "@/app/admin/actions";
import { AdminActionForm } from "@/components/admin/admin-action-form";
import {
  AdminBadge,
  AdminCard,
  AdminDataError,
  AdminEmpty,
  AdminPageHeader,
  AdminTabs,
} from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/dal";
import {
  listAdminEnquiries,
  type AdminEnquiry,
  type EnquiryFilter,
} from "@/lib/admin/data";
import { formatDateTime } from "@/lib/admin/format";
import { whatsappReadyPhone } from "@/lib/phone";
import { whatsappLink } from "@/lib/whatsapp";

export const instant = false;

export const metadata: Metadata = { title: "Enquiries" };

const FILTERS: EnquiryFilter[] = ["all", "new", "contacted"];

function replyMessage(enquiry: AdminEnquiry): string {
  const lines = [
    `Hello ${enquiry.name} 👋 Thanks for your enquiry on Watamu Hub${enquiry.propertySlug ? ` about "${enquiry.propertySlug}"` : ""}.`,
  ];
  if (enquiry.message) {
    lines.push("", `You asked: "${enquiry.message}"`);
  }
  lines.push("", "How can we help?");
  return lines.join("\n");
}

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const filter: EnquiryFilter = FILTERS.includes(params.filter as EnquiryFilter)
    ? (params.filter as EnquiryFilter)
    : "all";
  const result = await listAdminEnquiries(filter);

  const tabs = [
    { href: "/admin/enquiries", label: "All", active: filter === "all" },
    {
      href: "/admin/enquiries?filter=new",
      label: "New",
      active: filter === "new",
    },
    {
      href: "/admin/enquiries?filter=contacted",
      label: "Contacted",
      active: filter === "contacted",
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Property enquiries"
        description="Messages from the /properties contact form, newest first. Reply on WhatsApp, then mark each one as contacted."
      />

      <AdminTabs items={tabs} label="Enquiry status" />

      {!result.ok ? (
        <AdminDataError result={result} />
      ) : result.data.length === 0 ? (
        <AdminEmpty title="No enquiries in this view">
          {filter === "new"
            ? "Every enquiry has been contacted."
            : "New enquiries from /properties will show up here."}
        </AdminEmpty>
      ) : (
        <ul className="space-y-4">
          {result.data.map((enquiry) => {
            const waNumber = whatsappReadyPhone(enquiry.phone);
            const waHref = waNumber
              ? whatsappLink(replyMessage(enquiry), waNumber)
              : null;
            return (
              <AdminCard key={enquiry.id}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-lg font-semibold text-night">
                        {enquiry.name}
                      </h2>
                      {enquiry.contactedAt ? (
                        <AdminBadge tone="green">contacted</AdminBadge>
                      ) : (
                        <AdminBadge tone="sun">new</AdminBadge>
                      )}
                      <span className="text-xs text-night/50">
                        {formatDateTime(enquiry.createdAt)}
                      </span>
                    </div>
                    {enquiry.message && (
                      <p className="mt-2 rounded-xl bg-sand px-4 py-3 text-sm whitespace-pre-line text-night/80">
                        {enquiry.message}
                      </p>
                    )}
                    <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-night/60 sm:grid-cols-2">
                      <div>
                        <dt className="inline font-semibold text-night/70">Phone: </dt>
                        <dd className="inline">{enquiry.phone}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Email: </dt>
                        <dd className="inline">{enquiry.email ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Property: </dt>
                        <dd className="inline">{enquiry.propertySlug ?? "—"}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-night/70">Source: </dt>
                        <dd className="inline">{enquiry.source}</dd>
                      </div>
                      {enquiry.contactedAt && (
                        <div>
                          <dt className="inline font-semibold text-night/70">Contacted: </dt>
                          <dd className="inline">{formatDateTime(enquiry.contactedAt)}</dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-start gap-2 sm:max-w-[12rem] sm:flex-col">
                    {waHref ? (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-full bg-mangrove px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-mangrove/90"
                      >
                        WhatsApp reply
                      </a>
                    ) : (
                      <span className="text-xs text-night/50">
                        No valid WhatsApp number
                      </span>
                    )}
                    {!enquiry.contactedAt && (
                      <AdminActionForm
                        action={markEnquiryContacted}
                        fields={{ id: enquiry.id }}
                        label="Mark as contacted"
                        pendingLabel="Saving…"
                        variant="neutral"
                      />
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
