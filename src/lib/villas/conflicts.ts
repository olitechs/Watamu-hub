import { daysBetween } from "@/lib/ical";

export interface BookingRange {
  id: string;
  start_date: string;
  end_date: string;
  source: string;
  summary: string | null;
  manual: boolean;
}

export interface BookingConflict {
  first: BookingRange;
  second: BookingRange;
  /** First overlapping night, inclusive. */
  start: string;
  /** Check-out of the overlap, exclusive. */
  end: string;
  nights: number;
}

function overlaps(a: BookingRange, b: BookingRange): boolean {
  return a.start_date < b.end_date && b.start_date < a.end_date;
}

/**
 * Find every pair of overlapping bookings. O(n²) in the worst case but breaks
 * early because bookings are sorted by start date and villas have small
 * calendars.
 */
export function findConflicts(bookings: BookingRange[]): BookingConflict[] {
  const sorted = [...bookings].sort(
    (a, b) =>
      a.start_date.localeCompare(b.start_date) ||
      a.end_date.localeCompare(b.end_date) ||
      a.id.localeCompare(b.id),
  );
  const conflicts: BookingConflict[] = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const first = sorted[i];
    for (let j = i + 1; j < sorted.length; j += 1) {
      const second = sorted[j];
      if (second.start_date >= first.end_date) break;
      if (!overlaps(first, second)) continue;
      const start =
        first.start_date > second.start_date
          ? first.start_date
          : second.start_date;
      const end = first.end_date < second.end_date ? first.end_date : second.end_date;
      if (start >= end) continue;
      conflicts.push({
        first,
        second,
        start,
        end,
        nights: daysBetween(start, end),
      });
    }
  }
  return conflicts;
}

/** Bookings occupying a given night (`ymd` is the night's date). */
export function bookingsOnNight(
  bookings: BookingRange[],
  ymd: string,
): BookingRange[] {
  return bookings.filter(
    (booking) => booking.start_date <= ymd && ymd < booking.end_date,
  );
}
