"use client";

import { cn } from "@/lib/utils";
import { useMotionPreference } from "./use-motion-preference";

/**
 * Footer switch that forces static mode on demand and persists the choice in
 * localStorage. It also reflects automatic static mode (system reduced motion,
 * Save-Data, low-end device or slow connection) and becomes disabled when
 * static mode is already controlled by those signals.
 */
export function MotionToggle({ className }: { className?: string }) {
  const {
    autoReduced,
    manualReduced,
    ready,
    setManualReduced,
  } = useMotionPreference();

  const checked = autoReduced || manualReduced;
  const disabled = !ready || autoReduced;
  const title = autoReduced
    ? "Reduced motion is on because of your device or connection settings"
    : manualReduced
      ? "Motion is reduced on this device"
      : "Turn off ambient motion and animation";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={
        autoReduced
          ? "Reduce motion — on because of device or connection settings"
          : "Reduce motion"
      }
      disabled={disabled}
      title={title}
      onClick={() => setManualReduced(!manualReduced)}
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 hover:border-white/25 hover:text-white disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      <span>Reduce motion</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-4 w-7 shrink-0 items-center rounded-full",
          checked ? "bg-lagoon" : "bg-white/20",
        )}
      >
        <span
          className={cn(
            "size-3 rounded-full bg-white shadow-sm transition-transform duration-200",
            checked ? "translate-x-3.5" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}
