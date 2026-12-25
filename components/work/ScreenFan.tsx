"use client";

import { useRef, type CSSProperties } from "react";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";
import { PhoneScreen, previewTrio } from "./PhoneScreen";

/**
 * Three phones, fanned: left and right tilted 5°, the centre one raised and on
 * top. They rise in one after another when the fan scrolls into view (the
 * shared data-reveal-group CSS) and spread a little further while an ancestor
 * `group/preview` is hovered (screens.css). Decorative: the card next to it
 * names the app, so the images carry no alt text.
 */
export function ScreenFan({
  project,
  sizes = "(min-width: 1024px) 200px, 30vw",
  className,
}: {
  project: Project;
  sizes?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useInViewAttribute(ref, { amount: 0.25, once: false });
  const trio = previewTrio(project);
  if (!trio) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-reveal-group=""
      className={cn("fan", className)}
      style={
        {
          "--reveal-y": "48px",
          "--reveal-duration": "0.8s",
          "--stagger-step": "0.09s",
        } as CSSProperties
      }
    >
      {/* Centre phone rises first, then the sides: --i orders the stagger. */}
      {trio.map((screen, i) => (
        <div key={screen.src} data-reveal-item="" style={{ "--i": i === 1 ? 0 : i === 0 ? 1 : 2 } as CSSProperties}>
          <div className="fan-tilt">
            <PhoneScreen screen={screen} sizes={sizes} decorative />
          </div>
        </div>
      ))}
    </div>
  );
}
