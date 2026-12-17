import type { Metadata } from "next";
import Link from "next/link";
import {
  BedDouble,
  CalendarDays,
  CalendarPlus,
  History,
  Link2,
  RefreshCw,
  Share2,
} from "lucide-react";

import {
  removeManualBookingAction,
  removeSourceAction,
  rotateExportTokenAction,
  syncNowAction,
} from "@/app/villas/actions";
import { AdminBadge, AdminEmpty, AdminNotice } from "@/components/admin/ui";
import { AddBookingForm } from "@/components/villas/add-booking-form";
import { AddSourceForm } from "@/components/villas/add-source-form";
import { AutoSync } from "@/components/villas/auto-sync";
import { ConflictList } from "@/components/villas/conflict-list";
import { CopyButton } from "@/components/villas/copy-button";
import { MonthCalendar } from "@/components/villas/month-calendar";
import { VillaActionForm } from "@/components/villas/villa-action-form";
import { VillaCreateForm } from "@/components/villas/villa-create-form";
import { daysBetween, todayInTimeZone } from "@/lib/ical";
import { requestOrigin } from "@/lib/request";
import { cn } from "@/lib/utils";
import { parseMonthKey } from "@/lib/villas/calendar";
import { findConflicts } from "@/lib/villas/conflicts";
import { getOwnerDashboard } from "@/lib/villas/data";
import { requireOwnerPage } from "@/lib/villas/dal";
import {
  displaySourceUrl,
  formatDateRange,
  relativeTime,
  sourceLabel,
  sourceMeta,
} from "@/lib/villas/format";
import type { BookingRow } from "@/lib/villas/types";

// Auth cookies + searchParams are read below outside <Suspense>.
export const instant = false;

export const metadata: Metadata = {
  title: "Owner dashboard",
  robots: { index: false, follow: false },
};

type DashboardSearchParams = {
  month?: string | string[];
  created?: string | string[];
};

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function nightsLabel(booking: BookingRow): string {
  const nights = daysBetween(booking.start_date, booking.end_date);
  return `${nights} night${nights === 1 ? "" : "s"}`;
}

const CARD =
  "rounded-2xl border border-night/8 bg-white p-4 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-6";

/**
 * Villa Sync owner dashboard.
 *
 * `requireOwnerPage()` verifies Supabase Auth + `profiles.role` server-side
 * before anything loads; the data loader then reads through the owner's
 * cookie-bound client so RLS limits every row to the owner's own villa.
 */
export default async function OwnerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>;
}) {
  const owner = await requireOwnerPage();
  const params = await searchParams;
  const result = await getOwnerDashboard(owner.id);

  if (!result.ok) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-coral/25 bg-coral/5 p-6 text-sm text-night"
      >
        <p className="font-semibold text-coral">Couldn&apos;t load your dashboard</p>
        <p className="mt-1 text-night/75">{result.message}</p>
        <Link
          href="/villas/dashboard"
          className="mt-3 inline-block font-semibold text-lagoon underline underline-offset-4"
        >
          Try again
        </Link>
      </div>
    );
  }

  if (!result.villa) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)] sm:p-8">
        <span className="inline-flex size-11 items-center justify-center rounded-xl bg-lagoon/12 text-lagoon">
          <CalendarPlus aria-hidden className="size-5" />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-semibold text-night">
          Set up your villa
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-night/65">
          Give your villa a name to start your one live calendar. Right after,
          you can connect Airbnb, Booking.com or other iCal links and add
          manual bookings.
        </p>
        <div className="mt-6">
          <VillaCreateForm />
        </div>
      </div>
    );
  }

  const villa = result.villa;
  const { sources, bookings } = result;
  const today = todayInTimeZone();
  const month = parseMonthKey(firstParam(params.month), today.slice(0, 7));
  const created = firstParam(params.created) === "1";
  const origin = await requestOrigin();
  const exportUrl = `${origin}/api/ical/${villa.export_token}.ics`;

  const conflicts = findConflicts(bookings);
  const upcoming = bookings
    .filter((booking) => booking.end_date >= today)
    .sort(
      (a, b) =>
        a.start_date.localeCompare(b.start_date) ||
        a.end_date.localeCompare(b.end_date),
    );
  const past = bookings
    .filter((booking) => booking.end_date < today)
    .sort((a, b) => b.start_date.localeCompare(a.start_date))
    .slice(0, 10);
  const MAX_UPCOMING = 40;
  const upcomingShown = upcoming.slice(0, MAX_UPCOMING);

  return (
    <div>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.18em] text-lagoon uppercase">
            <CalendarDays aria-hidden className="size-3.5" />
            Owner dashboard
          </p>
          <h1 className="mt-1 font-heading text-2xl font-semibold break-words text-night sm:text-3xl">
            {villa.name}
          </h1>
          <p className="mt-1 text-sm text-night/65">
            {upcoming.length === 0
              ? "No upcoming stays yet"
              : `${upcoming.length} upcoming stay${upcoming.length === 1 ? "" : "s"}`}
            {" · "}
            {sources.length} connected calendar
            {sources.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {sources.length > 0 && <AutoSync />}
          {sources.length > 0 && (
            <VillaActionForm
              action={syncNowAction}
              fields={{ mode: "force" }}
              label="Sync now"
              pendingLabel="Syncing…"
              variant="primary"
            />
          )}
        </div>
      </header>

      {created && (
        <AdminNotice tone="success">
          <span className="font-semibold">Your villa is ready.</span> Connect
          your Airbnb or Booking.com iCal links, or add a manual booking to
          block dates.
        </AdminNotice>
      )}

      {conflicts.length > 0 && (
        <div className="mb-6">
          <ConflictList conflicts={conflicts} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          <MonthCalendar month={month} bookings={bookings} today={today} />

          {/* iCal sources */}
          <section aria-labelledby="sources-heading" className={CARD}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-lagoon/10 text-lagoon">
                <Link2 aria-hidden className="size-5" />
              </span>
              <div>
                <h2
                  id="sources-heading"
                  className="font-heading text-lg font-semibold text-night"
                >
                  Calendar links
                </h2>
                <p className="mt-0.5 text-sm text-night/60">
                  Import Airbnb, Booking.com or another iCal feed. Sources
                  refresh when this page opens (at most every 10 minutes), when
                  you press Sync now, and in the background on a schedule.
                </p>
              </div>
            </div>

            {sources.length === 0 ? (
              <div className="mt-5">
                <AdminEmpty title="No calendars connected yet">
                  Paste an Airbnb or Booking.com export link below — it only
                  needs to be an https:// link.
                </AdminEmpty>
              </div>
            ) : (
              <ul className="mt-5 space-y-3">
                {sources.map((source) => {
                  const meta = sourceMeta(source.source);
                  const label = sourceLabel(source.source, source.label);
                  return (
                    <li
                      key={source.id}
                      className="rounded-xl border border-night/8 px-4 py-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              aria-hidden
                              className={cn("size-2.5 rounded-full", meta.dot)}
                            />
                            <AdminBadge tone={meta.badge}>{label}</AdminBadge>
                            <span className="text-xs break-all text-night/45">
                              {displaySourceUrl(source.url)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-night/55">
                            {source.last_synced_at
                              ? `Last synced ${relativeTime(source.last_synced_at)}`
                              : source.last_attempted_at
                                ? `Last attempt ${relativeTime(source.last_attempted_at)} — not synced yet`
                                : "Not synced yet"}
                          </p>
                          {source.last_error && (
                            <p
                              role="alert"
                              className="mt-2 rounded-lg border border-coral/25 bg-coral/5 px-3 py-2 text-xs text-night"
                            >
                              <span className="font-semibold text-coral">
                                Sync failed:
                              </span>{" "}
                              {source.last_error}
                            </p>
                          )}
                        </div>
                        <VillaActionForm
                          action={removeSourceAction}
                          fields={{ sourceId: source.id }}
                          label="Remove"
                          pendingLabel="Removing…"
                          variant="danger"
                          confirm={`Remove this ${label} calendar? Its synced bookings will be removed from your calendar too. Manual bookings are kept.`}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-5 border-t border-night/8 pt-5">
              <h3 className="text-sm font-semibold text-night">
                Connect a calendar
              </h3>
              <p className="mt-1 mb-4 text-xs leading-relaxed text-night/55">
                Airbnb: Calendar → Sync calendars → Export calendar. Booking.com:
                Calendar → Export calendar. Only https:// links on public
                internet hosts are accepted.
              </p>
              <AddSourceForm />
            </div>
          </section>

          {/* Bookings list */}
          <section aria-labelledby="bookings-heading" className={CARD}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-mangrove/10 text-mangrove">
                <BedDouble aria-hidden className="size-5" />
              </span>
              <div>
                <h2
                  id="bookings-heading"
                  className="font-heading text-lg font-semibold text-night"
                >
                  Bookings &amp; blocked dates
                </h2>
                <p className="mt-0.5 text-sm text-night/60">
                  Everything merged from your calendars and manual entries.
                  Synced bookings are changed at their source; manual bookings
                  can be removed here.
                </p>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="mt-5">
                <AdminEmpty title="Nothing on the calendar yet">
                  Connect a calendar above or add a manual booking to block
                  dates.
                </AdminEmpty>
              </div>
            ) : (
              <div className="mt-5 space-y-6">
                <div>
                  <h3 className="mb-2 text-xs font-semibold tracking-[0.14em] text-night/45 uppercase">
                    Upcoming &amp; current
                  </h3>
                  {upcomingShown.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-night/12 px-4 py-4 text-sm text-night/55">
                      No upcoming stays or blocks.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {upcomingShown.map((booking) => (
                        <BookingListItem key={booking.id} booking={booking} />
                      ))}
                    </ul>
                  )}
                  {upcoming.length > upcomingShown.length && (
                    <p className="mt-2 text-xs text-night/55">
                      Showing the next {MAX_UPCOMING} of {upcoming.length}{" "}
                      upcoming entries.
                    </p>
                  )}
                </div>

                {past.length > 0 && (
                  <div>
                    <h3 className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-night/45 uppercase">
                      <History aria-hidden className="size-3.5" />
                      Recently finished
                    </h3>
                    <ul className="space-y-2">
                      {past.map((booking) => (
                        <BookingListItem key={booking.id} booking={booking} />
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-6">
          {/* Export calendar */}
          <section aria-labelledby="export-heading" className={CARD}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-sun/25 text-night">
                <Share2 aria-hidden className="size-5" />
              </span>
              <div>
                <h2
                  id="export-heading"
                  className="font-heading text-lg font-semibold text-night"
                >
                  Export calendar
                </h2>
                <p className="mt-0.5 text-sm text-night/60">
                  Subscribe Airbnb or Booking.com to this private link so
                  manual and direct bookings block dates there too.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-night/10 bg-sand/60 px-3 py-2.5">
              <code className="block font-mono text-[11px] leading-relaxed break-all text-night/80">
                {exportUrl}
              </code>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton text={exportUrl} label="Copy link" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-night/55">
              The feed contains unavailable dates only — never guest names,
              notes or booking sources.
            </p>

            <details className="mt-3 rounded-xl border border-night/8 px-3 py-2 text-xs text-night/60">
              <summary className="cursor-pointer font-semibold text-night/75">
                How to subscribe
              </summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4">
                <li>Copy the export link above.</li>
                <li>
                  Airbnb: Calendar → Sync calendars → Add calendar → paste the
                  link.
                </li>
                <li>
                  Booking.com: Calendar → Sync calendars → paste the link as an
                  iCal import.
                </li>
              </ol>
            </details>

            <div className="mt-4 border-t border-night/8 pt-4">
              <VillaActionForm
                action={rotateExportTokenAction}
                label="Rotate link"
                pendingLabel="Rotating…"
                variant="neutral"
                confirm="Rotate the export link? The old link stops working immediately, so any calendar still subscribed to it will stop updating until you paste the new one."
              />
              <p className="mt-1.5 text-xs leading-relaxed text-night/50">
                Anyone with the link can read your unavailable dates. Rotate it
                any time to revoke the old link.
              </p>
            </div>
          </section>

          {/* Manual booking */}
          <section aria-labelledby="manual-heading" className={CARD}>
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-mangrove/10 text-mangrove">
                <CalendarPlus aria-hidden className="size-5" />
              </span>
              <div>
                <h2
                  id="manual-heading"
                  className="font-heading text-lg font-semibold text-night"
                >
                  Add a manual booking
                </h2>
                <p className="mt-0.5 text-sm text-night/60">
                  Block dates for a direct guest, owner stay or maintenance.
                  Manual blocks are included in your export calendar.
                </p>
              </div>
            </div>
            <div className="mt-4">
              <AddBookingForm />
            </div>
          </section>

          <p className="flex items-center gap-1.5 px-1 text-xs text-night/45">
            <RefreshCw aria-hidden className="size-3.5" />
            Sources sync on open (throttled), on demand and on a schedule.
          </p>
        </aside>
      </div>
    </div>
  );
}

function BookingListItem({ booking }: { booking: BookingRow }) {
  const meta = sourceMeta(booking.source);
  const label = sourceLabel(booking.source);

  return (
    <li className="rounded-xl border border-night/8 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", meta.dot)}
            />
            <AdminBadge tone={meta.badge}>{label}</AdminBadge>
            <span className="text-sm font-semibold text-night">
              {formatDateRange(booking.start_date, booking.end_date)}
            </span>
            <span className="text-xs text-night/50">
              {nightsLabel(booking)}
            </span>
          </div>
          <p className="mt-1 text-sm break-words text-night/65">
            {booking.summary
              ? booking.summary
              : booking.manual
                ? "Manual block"
                : `Synced from ${label}`}
          </p>
        </div>
        {booking.manual && (
          <VillaActionForm
            action={removeManualBookingAction}
            fields={{ bookingId: booking.id }}
            label="Remove"
            pendingLabel="Removing…"
            variant="danger"
            confirm="Remove this manual booking? The dates will become available again."
          />
        )}
      </div>
    </li>
  );
}
