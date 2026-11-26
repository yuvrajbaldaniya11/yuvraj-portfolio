import type { CSSProperties } from "react";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";
import { InView } from "./InView";
import { nameLines } from "./name-paths";

/**
 * Hero name as hollow "neon tube" glyph outlines (Caveat outlines, stroked, no
 * fill; final period in the accent). CSS-only draw-in (900ms per contour, 90ms
 * stagger from 150ms) then an accent glint along each stroke (2600ms, delay
 * 1500 + i·240ms; paused off-screen; two sweeps, see .hw-shine in globals.css). Reduced
 * motion: static full name. Renders the page <h1> (sr-only) unless
 * `heading={false}`. Server component: the glyph path data ships as markup
 * only, never in the client bundle.
 */
export function HandwrittenName({ className, heading = true }: { className?: string; heading?: boolean }) {
  let index = 0;

  return (
    <InView data-hw="" amount={0} once={false} className={cn("py-1", className)}>
      {heading && <h1 className="sr-only">{site.name}</h1>}
      {nameLines.map((line, li) => {
        const isLast = li === nameLines.length - 1;
        const paths = line.paths.map((p, pi) => ({
          ...p,
          i: index++,
          accent: isLast && pi === line.paths.length - 1,
        }));
        return (
          <svg
            key={line.text}
            viewBox={`0 0 ${line.w} ${line.h}`}
            fill="none"
            aria-hidden="true"
            className="block h-[clamp(3rem,7.5vw,5.6rem)] w-auto overflow-visible"
          >
            {paths.map((p) => (
              <path
                key={`d${p.i}`}
                d={p.d}
                pathLength={1}
                className="hw-draw"
                style={{ "--i": p.i } as CSSProperties}
                stroke={p.accent ? "hsl(var(--primary))" : "hsl(var(--foreground))"}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {paths.map((p) => (
              <path
                key={`s${p.i}`}
                d={p.d}
                pathLength={1}
                className="hw-shine"
                style={{ "--i": p.i, "--p": Math.min(80, p.len * 0.35) / p.len } as CSSProperties}
                stroke="hsl(var(--primary))"
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        );
      })}
    </InView>
  );
}
