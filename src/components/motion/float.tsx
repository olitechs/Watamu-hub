"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInView } from "./use-in-view";
import { useMotionPreference } from "./use-motion-preference";

export interface FloatProps {
  children: ReactNode;
  className?: string;
  /** Peak vertical travel in pixels; negative floats upward. */
  distance?: number;
  durationSeconds?: number;
  delaySeconds?: number;
  style?: CSSProperties;
}

/**
 * Gentle looping vertical float (transform only). Pauses when offscreen or
 * when the tab is hidden, and never animates in static mode.
 */
export function Float({
  children,
  className,
  distance = -8,
  durationSeconds = 7,
  delaySeconds = 0,
  style,
}: FloatProps) {
  const { reduced } = useMotionPreference();
  const { ref, active } = useInView<HTMLDivElement>();

  const motionStyle = {
    ...style,
    "--motion-float-y": `${distance}px`,
    "--motion-duration": `${durationSeconds}s`,
    animationDelay: `${delaySeconds}s`,
    animationPlayState: active && !reduced ? "running" : "paused",
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={cn(!reduced && "motion-float", className)}
      style={motionStyle}
    >
      {children}
    </div>
  );
}
