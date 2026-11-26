"use client";

import { useRef, type CSSProperties } from "react";
import { scrollToSection } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";

// Original line glyph: a phone with an app grid, wired out to circuit traces on
// both sides. Used only as an alpha mask, so stroke color is irrelevant.
const GLYPH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
<rect x="55" y="8" width="40" height="84" rx="8"/>
<path d="M70 16h10M69 83h12"/>
<rect x="62.5" y="27" width="10" height="10" rx="2.5"/>
<rect x="77.5" y="27" width="10" height="10" rx="2.5"/>
<rect x="62.5" y="42" width="10" height="10" rx="2.5"/>
<rect x="77.5" y="42" width="10" height="10" rx="2.5"/>
<path d="M63 63h24M63 71h15"/>
<path d="M55 30H41l-8-8H21M55 50H13M55 70H43l-8 8H23"/>
<path d="M95 30h14l8-8h12M95 50h42M95 70h12l8 8h12"/>
<circle cx="16.5" cy="22" r="4"/><circle cx="8.5" cy="50" r="4"/><circle cx="18.5" cy="78" r="4"/>
<circle cx="133.5" cy="22" r="4"/><circle cx="141.5" cy="50" r="4"/><circle cx="131.5" cy="78" r="4"/>
</svg>`;

const MASK_URL = `url("data:image/svg+xml,${encodeURIComponent(GLYPH_SVG)}")`;

const mask: CSSProperties = {
  WebkitMaskImage: MASK_URL,
  maskImage: MASK_URL,
  WebkitMaskSize: "contain",
  maskSize: "contain",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  maskPosition: "center",
};

const streak = (deg: number) =>
  `linear-gradient(${deg}deg, transparent 44%, var(--circuit-glow) 47.5%, var(--circuit-core) 50%, var(--circuit-glow) 52.5%, transparent 56%)`;

const BLOOM =
  "radial-gradient(circle at 50% 52%, transparent 33%, var(--circuit-glow) 41%, var(--circuit-core) 45%, var(--circuit-glow) 49%, transparent 57%)";

// Loops pause while the glyph is off-screen (only once JS has run).
const pausable = "[html.js_[data-glyph]:not([data-inview])_&]:[animation-play-state:paused]";

/**
 * Hero glyph button (replaces the reference's masked brain): halo, pulsing base
 * fill, two light streaks and a bloom, all clipped to the glyph. Loops speed up
 * on hover/focus and pause off-screen. Click → smooth scroll to #skills.
 */
export function DeviceGlyph({ className }: { className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useInViewAttribute(ref, { amount: 0.2, once: false });

  return (
    <button
      ref={ref}
      data-glyph=""
      type="button"
      onClick={() => scrollToSection("skills")}
      aria-label="Jump to Capabilities section"
      title="Click to explore my capabilities"
      className={cn(
        "group relative inline-flex aspect-[512/341] items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-[12%] rounded-full bg-primary/25 blur-xl transition-colors group-hover:bg-primary/50 group-focus-visible:bg-primary/50",
          "animate-[circuit-halo_3.6s_ease-in-out_infinite] will-change-[opacity,transform]",
          pausable,
        )}
      />
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-primary",
          "animate-[circuit-base_3.6s_ease-in-out_infinite] group-hover:[animation-duration:1.6s] group-focus-visible:[animation-duration:1.6s]",
          pausable,
        )}
        style={mask}
      />
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden" style={mask}>
        <span
          className={cn(
            "absolute -inset-y-full left-0 w-full",
            "animate-[circuit-flow_2.6s_linear_infinite] group-hover:[animation-duration:1.15s] group-focus-visible:[animation-duration:1.15s]",
            pausable,
          )}
          style={{ backgroundImage: streak(160) }}
        />
      </span>
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden" style={mask}>
        <span
          className={cn(
            "absolute -inset-y-full left-0 w-full opacity-75 group-hover:opacity-100 group-focus-visible:opacity-100",
            "animate-[circuit-flow-reverse_3.9s_linear_-1.3s_infinite] group-hover:[animation-duration:1.7s] group-focus-visible:[animation-duration:1.7s]",
            pausable,
          )}
          style={{ backgroundImage: streak(205) }}
        />
      </span>
      <span aria-hidden="true" className="absolute inset-0 overflow-hidden" style={mask}>
        <span
          className={cn(
            "absolute inset-0",
            "animate-[circuit-bloom_4.2s_ease-out_-0.8s_infinite] group-hover:[animation-duration:1.9s] group-focus-visible:[animation-duration:1.9s]",
            pausable,
          )}
          style={{ backgroundImage: BLOOM }}
        />
      </span>
    </button>
  );
}
