import type { CSSProperties, ReactNode } from "react";

const stroke = { fill: "none", stroke: "hsl(var(--primary))", strokeWidth: 1.5, strokeLinecap: "round" } as const;

// Abstract accent glyphs, picked by note index (no imagery, no claims).
const GLYPHS: ReactNode[] = [
  // gauge arcs
  <g key="g0" {...stroke}>
    <path d="M10 70a50 50 0 0 1 100 0" opacity=".35" />
    <path d="M24 70a36 36 0 0 1 72 0" opacity=".6" />
    <path d="M38 70a22 22 0 0 1 44 0" />
    <path d="M60 70 84 40" strokeWidth={2.5} />
    <circle cx="60" cy="70" r="3.5" fill="hsl(var(--primary))" stroke="none" />
  </g>,
  // ping rings
  <g key="g1" {...stroke}>
    <circle cx="60" cy="42" r="34" opacity=".25" />
    <circle cx="60" cy="42" r="23" opacity=".5" />
    <circle cx="60" cy="42" r="12" />
    <circle cx="60" cy="42" r="4" fill="hsl(var(--primary))" stroke="none" />
  </g>,
  // rising bars
  <g key="g2" {...stroke}>
    <path d="M14 74h92" opacity=".35" />
    <rect x="20" y="52" width="14" height="22" rx="2" opacity=".45" />
    <rect x="42" y="38" width="14" height="36" rx="2" opacity=".65" />
    <rect x="64" y="26" width="14" height="48" rx="2" opacity=".85" />
    <rect x="86" y="12" width="14" height="62" rx="2" fill="hsl(var(--primary) / .18)" />
  </g>,
  // stacked layers
  <g key="g3" {...stroke}>
    <rect x="16" y="34" width="56" height="40" rx="4" opacity=".35" />
    <rect x="32" y="22" width="56" height="40" rx="4" opacity=".6" />
    <rect x="48" y="10" width="56" height="40" rx="4" fill="hsl(var(--primary) / .12)" />
    <path d="m66 30 6 6 12-12" strokeWidth={2.5} />
  </g>,
];

/**
 * Typographic cover for a note: grid, accent glyph, outlined index, tag label.
 * The cover is a size container: the index scales with the card width
 * (--num) and the tag label is capped to the space left of it, so the two
 * never overlap at any card width.
 */
export function NoteCover({ index, tags }: { index: number; tags: string[] }) {
  return (
    <div
      className="@container relative size-full overflow-hidden bg-secondary [--num:clamp(3rem,24cqw,5.5rem)]"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)",
          backgroundSize: "1.5rem 1.5rem",
        }}
      />
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(circle at 22% 40%, hsl(var(--primary) / .16), transparent 55%)" }}
      />
      {/* Hidden on the narrowest covers (320px screens), where the wrapped tag label needs the room. */}
      <svg viewBox="0 0 120 84" className="absolute left-[7%] top-[9%] h-[39%] max-w-[38%] @max-[16rem]:hidden">
        {GLYPHS[index % GLYPHS.length]}
      </svg>
      <span
        className="text-outline-primary stretch-110 absolute -bottom-[0.12em] right-3 text-[length:var(--num)] font-extrabold leading-none tracking-tight"
        style={{ "--outline-alpha": 0.6, "--outline-width": "1.5px" } as CSSProperties}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span className="mono-label absolute bottom-3 left-4 max-w-[calc(100%-2.75rem-var(--num)*1.35)] uppercase leading-snug text-accent">
        {/* No-break space: a "·" never starts a line on its own. */}
        {tags.join("\u00a0· ")}
      </span>
    </div>
  );
}
