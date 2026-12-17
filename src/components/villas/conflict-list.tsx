import { AlertTriangle } from "lucide-react";

import { cn } from "@/lib/utils";
import type { BookingConflict } from "@/lib/villas/conflicts";
import { formatDateRange, sourceLabel, sourceMeta } from "@/lib/villas/format";

export function ConflictList({ conflicts }: { conflicts: BookingConflict[] }) {
  if (conflicts.length === 0) return null;
  const shown = conflicts.slice(0, 8);

  return (
    <section
      role="alert"
      aria-labelledby="conflicts-heading"
      className="rounded-2xl border border-coral/30 bg-coral/5 p-4 sm:p-5"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0 text-coral" />
        <div className="min-w-0">
          <h2
            id="conflicts-heading"
            className="text-sm font-semibold text-night"
          >
            {conflicts.length === 1
              ? "1 overlapping booking — double-booking risk"
              : `${conflicts.length} overlapping bookings — double-booking risk`}
          </h2>
          <p className="mt-1 text-sm text-night/70">
            These stays share at least one night. Edit the source calendar or
            remove the manual entry before confirming a guest.
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-night/80">
            {shown.map((conflict) => (
              <li
                key={`${conflict.first.id}-${conflict.second.id}`}
                className="flex flex-wrap items-center gap-x-2 gap-y-1"
              >
                <span className="font-semibold text-night">
                  {formatDateRange(conflict.start, conflict.end)}
                </span>
                <span className="text-xs text-night/70">
                  ({conflict.nights} night{conflict.nights === 1 ? "" : "s"})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      sourceMeta(conflict.first.source).dot,
                    )}
                  />
                  {sourceLabel(conflict.first.source)}
                  {conflict.first.summary ? (
                    <span className="max-w-[12rem] truncate text-night/70">
                      ({conflict.first.summary})
                    </span>
                  ) : null}
                </span>
                <span className="text-night/70">×</span>
                <span className="inline-flex items-center gap-1">
                  <span
                    className={cn(
                      "size-2 rounded-full",
                      sourceMeta(conflict.second.source).dot,
                    )}
                  />
                  {sourceLabel(conflict.second.source)}
                  {conflict.second.summary ? (
                    <span className="max-w-[12rem] truncate text-night/70">
                      ({conflict.second.summary})
                    </span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
          {conflicts.length > shown.length && (
            <p className="mt-2 text-xs text-night/70">
              + {conflicts.length - shown.length} more overlap
              {conflicts.length - shown.length === 1 ? "" : "s"}.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
