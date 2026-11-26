"use client";

import { useScroll, useSpring } from "motion/react";
import * as m from "motion/react-m";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";

/** Fixed 2px accent bar at the very top; scaleX follows page scroll (spring 120/24/.35). */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const spring = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.35 });
  const reduced = useReducedMotionPref();
  return (
    <m.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-primary"
      style={{ scaleX: reduced ? scrollYProgress : spring }}
    />
  );
}
