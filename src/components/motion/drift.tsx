"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInView } from "./use-in-view";
import { useMotionPreference } from "./use-motion-preference";

export interface DriftProps {
  children: ReactNode;
  className?: string;
  /** Horizontal drift in pixels at the midpoint. */
  distanceX?: number;
  /** Vertical drift in pixels at the midpoint. */
  distanceY?: number;
  /** Small rotation in degrees at the midpoint. */
  rotate?: number;
  durationSeconds?: number;
  delaySeconds?: number;
  style?: CSSProperties;
}

/**
 * Slow two-axis drift/rotation loop (transform only). Pauses offscreen and
 * when the tab is hidden; static in reduced-motion mode.
 */
export function Drift({
  children,
  className,
  distanceX = 12,
  distanceY = -6,
  rotate = 1.5,
  durationSeconds = 14,
  delaySeconds = 0,
  style,
}: DriftProps) {
  const { reduced } = useMotionPreference();
  const { ref, active } = useInView<HTMLDivElement>();

  const motionStyle = {
    ...style,
    "--motion-drift-x": `${distanceX}px`,
    "--motion-drift-y": `${distanceY}px`,
    "--motion-drift-rotate": `${rotate}deg`,
    "--motion-duration": `${durationSeconds}s`,
    animationDelay: `${delaySeconds}s`,
    animationPlayState: active && !reduced ? "running" : "paused",
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={cn(!reduced && "motion-drift", className)}
      style={motionStyle}
    >
      {children}
    </div>
  );
}
