import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  monthGrid,
  monthKeyString,
  shiftMonth,
  type MonthKey,
} from "@/lib/villas/calendar";
import { bookingsOnNight, type BookingRange } from "@/lib/villas/conflicts";
import { formatMonthLabel, sourceLabel, sourceMeta, SOURCE_META } from "@/lib/villas/format";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthCalendar({
  month,
  bookings,
  today,
}: {
  month: MonthKey;
  bookings: BookingRange[];
  today: string;
}) {
  const cells = monthGrid(month);
  const prev = monthKeyString(shiftMonth(month, -1));
  const next = monthKeyString(shiftMonth(month, 1));

  return (
    <section
      id="calendar"
      aria-labelledby="calendar-heading"
      className="scroll-mt-24 rounded-2xl border border-night/8 bg-white p-4 shadow-[0_4px_20px_rgb(11_42_60/0.04)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="calendar-heading"
          className="font-heading text-lg font-semibold text-night"
        >
          {formatMonthLabel(month.year, month.month)}
        </h2>
        <div className="flex items-center gap-1.5">
          <Link
            href={`/villas/dashboard?month=${prev}#calendar`}
            aria-label="Previous month"
            className="inline-flex size-9 items-center justify-center rounded-full border border-night/10 text-night transition-colors hover:bg-night/5"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </Link>
          <Link
            href={`/villas/dashboard?month=${next}#calendar`}
            aria-label="Next month"
            className="inline-flex size-9 items-center justify-center rounded-full border border-night/10 text-night transition-colors hover:bg-night/5"
          >
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold tracking-wide text-night/45 uppercase">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const dayBookings = bookingsOnNight(bookings, cell.date);
          const hasConflict = dayBookings.length > 1;
          const isToday = cell.date === today;
          const title =
            dayBookings.length > 0
              ? `${cell.date}: ${dayBookings
                  .map((booking) =>
                    booking.summary
                      ? `${sourceLabel(booking.source)} – ${booking.summary}`
                      : sourceLabel(booking.source),
                  )
                  .join("; ")}`
              : cell.date;

          return (
            <div
              key={cell.date}
              title={title}
              aria-label={title}
              className={cn(
                "flex min-h-16 flex-col rounded-lg border p-1.5 sm:min-h-20",
                cell.inMonth
                  ? "border-night/8 bg-white"
                  : "border-transparent bg-night/[0.02]",
                hasConflict && "border-coral/60 ring-1 ring-coral/30",
                isToday && !hasConflict && "border-lagoon/60",
              )}
            >
              <span
                className={cn(
                  "text-xs font-semibold",
                  cell.inMonth ? "text-night/75" : "text-night/30",
                  isToday && "text-lagoon",
                )}
              >
                {cell.day}
              </span>
              <div className="mt-1 flex flex-1 flex-col justify-end gap-0.5">
                {dayBookings.slice(0, 3).map((booking) => (
                  <span
                    key={booking.id}
                    className={cn(
                      "block h-1.5 w-full rounded-full",
                      sourceMeta(booking.source).bar,
                    )}
                  />
                ))}
                {dayBookings.length > 3 && (
                  <span className="text-[9px] leading-none font-semibold text-night/50">
                    +{dayBookings.length - 3}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-night/60">
        {(["airbnb", "booking", "other", "manual"] as const).map((source) => {
          const meta = SOURCE_META[source];
          return (
            <span key={source} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2.5 rounded-full", meta.dot)} />
              {meta.label}
            </span>
          );
        })}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm border border-coral/60 ring-1 ring-coral/30" />
          Overlap
        </span>
      </div>
    </section>
  );
}
