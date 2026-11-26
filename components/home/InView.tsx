"use client";

import { useRef, type ReactNode } from "react";
import { useInViewAttribute, type InViewOptions } from "@/components/motion/useInViewAttribute";

type Tag = "div" | "ul";

/**
 * Element that toggles `data-inview` while it is on screen, around server-rendered
 * children. Lets static SVG/markup stay in server components (no path data in
 * the client bundle) while CSS keyed on `[data-inview]` drives the animation.
 *
 * @example <InView data-hw="" once={false} amount={0}>{svg}</InView>
 */
export function InView({
  as: Comp = "div",
  children,
  className,
  amount,
  once,
  "aria-label": ariaLabel,
  ...data
}: {
  as?: Tag;
  children: ReactNode;
  className?: string;
  amount?: InViewOptions["amount"];
  once?: InViewOptions["once"];
  "aria-label"?: string;
} & { [key: `data-${string}`]: string }) {
  const ref = useRef<HTMLDivElement & HTMLUListElement>(null);
  useInViewAttribute(ref, { amount, once });
  return (
    <Comp ref={ref} className={className} aria-label={ariaLabel} {...data}>
      {children}
    </Comp>
  );
}
