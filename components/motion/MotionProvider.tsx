"use client";

import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";

// Feature bundles load in a separate chunk after hydration, so the shared
// layout (ScrollProgress, BackToTop, Header, palette) only ships the small
// `m` components instead of the full `motion` bundle on every route.
const loadAnimation = () => import("./features").then((r) => r.animationFeatures);
const loadLayout = () => import("./features").then((r) => r.layoutFeatures);

/**
 * App-wide motion defaults: lazy-loaded animation features (use `m.*` from
 * "motion/react-m") and prefers-reduced-motion for every animation.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Adds layout animations (layoutId) for the subtree; used by the home header. */
export function LayoutMotion({ children }: { children: ReactNode }) {
  return <LazyMotion features={loadLayout}>{children}</LazyMotion>;
}
