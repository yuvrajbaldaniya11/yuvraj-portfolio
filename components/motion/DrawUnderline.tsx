"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";
import { useInViewAttribute } from "./useInViewAttribute";

/**
 * Hand-drawn wavy accent underline (reference path) that draws in via
 * stroke-dashoffset, 950ms ease-out-quad after 250ms, each time it enters view.
 */
export function DrawUnderline({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useInViewAttribute(ref, { amount: 0.5, once: false });
  return (
    <svg
      ref={ref}
      data-draw-underline=""
      className={cn("mt-4 block h-[10px] w-[190px] overflow-visible md:w-[230px]", className)}
      viewBox="0 0 230 10"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M3 7 C 55 2.5, 120 9.5, 165 5.5 S 215 4, 227 5"
        pathLength={1}
        stroke="hsl(var(--primary))"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
