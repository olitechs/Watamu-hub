"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { useInView } from "./use-in-view";
import { useMotionPreference } from "./use-motion-preference";

function formatNumber(value: number, decimals: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const fixed = Math.abs(safe).toFixed(decimals);
  const [whole, fraction] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${safe < 0 ? "-" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

export interface CountUpProps {
  /** Final number to display. */
  value: number;
  /** Number to start from. Defaults to 0. */
  from?: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  /** Fixed decimal places. Defaults to 0. */
  decimals?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * Counts a number up once it enters the viewport with requestAnimationFrame,
 * pausing while offscreen or when the tab is hidden. Reduced-motion/static
 * mode renders the final value immediately. The visible number is aria-hidden
 * and the final value is supplied as sr-only text so screen readers never
 * announce intermediate frames.
 */
export function CountUp({
  value,
  from = 0,
  durationMs = 1200,
  prefix = "",
  suffix = "",
  decimals = 0,
  className,
  style,
}: CountUpProps) {
  const { reduced } = useMotionPreference();
  const { ref, active } = useInView<HTMLSpanElement>({ threshold: 0.2 });
  const [display, setDisplay] = useState(value);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (reduced || !active || finishedRef.current) return;

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = Math.max(0, now - last);
      last = now;
      elapsedRef.current += delta;
      const progress =
        durationMs <= 0 ? 1 : Math.min(1, elapsedRef.current / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);

      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        finishedRef.current = true;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced, from, value, durationMs]);

  const finalText = `${prefix}${formatNumber(value, decimals)}${suffix}`;
  const shownText = reduced
    ? finalText
    : `${prefix}${formatNumber(display, decimals)}${suffix}`;

  return (
    <span
      ref={ref}
      className={cn("tabular-nums", className)}
      style={style}
    >
      <span aria-hidden="true">{shownText}</span>
      <span className="sr-only">{finalText}</span>
    </span>
  );
}
