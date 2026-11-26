"use client";

import { useRef, type ReactNode } from "react";
import { animate } from "motion/react";
import { cn } from "@/lib/utils";
import { hasFinePointer, prefersReducedMotion } from "./useReducedMotionPref";

/**
 * Pulls its child toward the cursor (offset × strength, 300ms ease-out) and
 * springs back elastically (~650ms) on leave. Fine pointers only; inert under
 * reduced motion.
 *
 * @example <Magnetic strength={0.35}><PillButton …/></Magnetic>
 */
export function Magnetic({
  children,
  strength = 0.35,
  className,
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || !hasFinePointer() || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * strength;
    const y = (e.clientY - (r.top + r.height / 2)) * strength;
    animate(el, { x, y }, { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] });
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    animate(el, { x: 0, y: 0 }, { type: "spring", duration: 0.65, bounce: 0.55 });
  };

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("inline-block will-change-transform", className)}
    >
      {children}
    </span>
  );
}
