"use client";

import { useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { useInViewAttribute } from "./useInViewAttribute";

export type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Start offset in px (rise distance). Default 24. */
  y?: number;
  /** Seconds. Default .6. */
  duration?: number;
  /** Seconds. Default 0. */
  delay?: number;
  /** Start scale (e.g. .9). Default 1. */
  scale?: number;
  /** Animate opacity too. false = rise only (hero column). Default true. */
  fade?: boolean;
  /** Reveal once (default) or re-hide when leaving like the reference's once:false. */
  once?: boolean;
  /** Visible fraction that triggers the reveal. Default .2. */
  amount?: number;
  /** CSS easing. Default cubic-bezier(.16,1,.3,1). */
  ease?: string;
  id?: string;
  style?: CSSProperties;
};

/**
 * Fade + rise on scroll into view. CSS-driven: visible without JS, static under
 * prefers-reduced-motion.
 *
 * @example <Reveal y={24} duration={0.55} delay={i * 0.08} once={false}>…</Reveal>
 */
export function Reveal({
  children,
  as: Comp = "div",
  className,
  y = 24,
  duration = 0.6,
  delay = 0,
  scale = 1,
  fade = true,
  once = true,
  amount = 0.2,
  ease,
  id,
  style,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useInViewAttribute(ref, { amount, once });
  const vars = {
    "--reveal-y": `${y}px`,
    "--reveal-duration": `${duration}s`,
    "--reveal-delay": `${delay}s`,
    "--reveal-scale": scale,
    "--reveal-from-opacity": fade ? 0 : 1,
    ...(ease ? { "--reveal-ease": ease } : {}),
    ...style,
  } as CSSProperties;
  return (
    <Comp ref={ref} id={id} data-reveal="" className={className} style={vars}>
      {children}
    </Comp>
  );
}
