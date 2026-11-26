import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MarqueeProps = {
  children: ReactNode;
  /** Seconds per loop. Default 20 (outline strip); capability track uses 32. */
  duration?: number;
  /** Pause while hovered or while something inside has focus. */
  pauseOnHover?: boolean;
  /** Copies of `children` in the track. Must be even (track moves -50%). Default 2. */
  copies?: number;
  className?: string;
  trackClassName?: string;
  /** Classes for each copy's flex row (use padding, not track gap, to keep the loop seamless). */
  groupClassName?: string;
  /** Hide the whole marquee from assistive tech (purely decorative strips). */
  decorative?: boolean;
};

/**
 * Infinite horizontal CSS marquee (translateX 0 → -50%, linear). Only the first
 * copy is exposed to assistive tech and keyboard; the duplicates are
 * aria-hidden + inert. Static under reduced motion; frozen by the "Pause
 * animations" switch (html[data-motion="off"] rule in globals.css).
 */
export function Marquee({
  children,
  duration = 20,
  pauseOnHover = false,
  copies = 2,
  className,
  trackClassName,
  groupClassName,
  decorative = false,
}: MarqueeProps) {
  return (
    <div className={cn("group overflow-hidden", className)} aria-hidden={decorative || undefined}>
      <div
        data-marquee-track=""
        className={cn(
          "flex w-max",
          pauseOnHover &&
            "group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]",
          trackClassName,
        )}
        // Longhands (no inline play-state) so pause classes can override it.
        style={{
          animationName: "marquee",
          animationDuration: `${duration}s`,
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
        }}
      >
        {Array.from({ length: copies }, (_, i) => (
          <div
            key={i}
            className={cn("flex shrink-0", groupClassName)}
            aria-hidden={i > 0 || undefined}
            inert={i > 0 || undefined}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
