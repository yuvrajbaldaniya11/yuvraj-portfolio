"use client";

import type { ReactNode } from "react";
import { useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "./useReducedMotionPref";

/**
 * Skews its content with scroll velocity (±max deg at ±2600px/s, spring
 * 500/18/.15), settling back to 0. Static under reduced motion.
 */
export function SkewOnScroll({
  children,
  max = 2.2,
  className,
}: {
  children: ReactNode;
  max?: number;
  className?: string;
}) {
  const reduced = useReducedMotionPref();
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { stiffness: 500, damping: 18, mass: 0.15 });
  const skewY = useTransform(smooth, [-2600, 0, 2600], [`-${max}deg`, "0deg", `${max}deg`], {
    clamp: true,
  });
  return (
    <m.div
      style={reduced ? undefined : { skewY, willChange: "transform" }}
      className={cn("inline-block align-bottom", className)}
    >
      {children}
    </m.div>
  );
}
