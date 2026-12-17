"use client";

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInView } from "./use-in-view";
import { useMotionPreference } from "./use-motion-preference";

export interface ParallaxProps {
  children: ReactNode;
  className?: string;
  /** Total travel in pixels over the element's pass through the viewport. */
  distance?: number;
  axis?: "x" | "y";
  style?: CSSProperties;
}

/**
 * Scroll-linked parallax using CSS scroll-driven animations
 * (`animation-timeline: view()`). Browsers without support get a no-op
 * (globals.css only enables the animation inside `@supports`). No scroll
 * listeners or JS per frame. Offscreen/hidden tabs and reduced-motion mode
 * drop the animation class entirely.
 */
export function Parallax({
  children,
  className,
  distance = 24,
  axis = "y",
  style,
}: ParallaxProps) {
  const { reduced } = useMotionPreference();
  const { ref, active } = useInView<HTMLDivElement>({
    threshold: 0,
    rootMargin: "10% 0px",
  });

  const x = axis === "x" ? distance : 0;
  const y = axis === "y" ? distance : 0;

  const parallaxStyle = {
    ...style,
    "--parallax-from-x": `${x}px`,
    "--parallax-from-y": `${y}px`,
    "--parallax-to-x": `${-x}px`,
    "--parallax-to-y": `${-y}px`,
  } as CSSProperties;

  return (
    <div
      ref={ref}
      className={cn(!reduced && active && "motion-parallax", className)}
      style={parallaxStyle}
    >
      {children}
    </div>
  );
}
