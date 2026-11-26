import { Magnetic } from "@/components/motion/Magnetic";
import { InView } from "../InView";
import { SpotFigure } from "./SpotFigure";
import { TECH_PATHS } from "./tech-icons";
import { TECH_TILES, type Tech } from "./tech";

/** Brand glyph with the reference's halo, breathing fill and hover glint. */
function TileIcon({ tech, id }: { tech: Tech; id: string }) {
  const d = TECH_PATHS[tech.icon];
  const grad = `tg-${id}`;
  const clip = `tc-${id}`;
  return (
    <span className="relative mx-auto block size-14 min-[360px]:max-sm:size-11 xl:size-16" aria-hidden="true">
      <span className="skl-halo absolute inset-[12%] rounded-full bg-primary/25 blur-xl" />
      <svg viewBox="0 0 24 24" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={grad} x1="0" y1="0" x2="1" y2="0.25">
            <stop offset="0.2" stopColor="transparent" />
            <stop offset="0.5" style={{ stopColor: "var(--circuit-core)" }} />
            <stop offset="0.8" stopColor="transparent" />
          </linearGradient>
          <clipPath id={clip}>
            <path d={d} />
          </clipPath>
        </defs>
        <path d={d} className="skl-dim" />
        <g clipPath={`url(#${clip})`}>
          <rect x="-10" y="-6" width="9" height="36" fill={`url(#${grad})`} className="skl-glint" />
        </g>
      </svg>
    </span>
  );
}

/**
 * Magnetic icon tiles with a cursor-following spotlight (reference `.cap-item`).
 * Server component (brand paths stay out of the client bundle). Each caption
 * scales with its tile (container query) so 10-letter labels such as
 * TYPESCRIPT fit whole down to 320px. Long skills labels show their short
 * form (Expo, Razorpay). 24 tiles fill every row of the 3 / 4 (from 360px) / 6 / 8 column grids.
 */
export function CapabilityTiles() {
  return (
    <InView
      as="ul"
      once={false}
      className="skl-tiles mb-10 grid grid-cols-3 gap-3 min-[360px]:grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
      aria-label="Core technologies"
    >
      {TECH_TILES.map((t, i) => (
        <li key={t.label}>
          <Magnetic strength={0.3} className="block h-full">
            <SpotFigure className="skl-tile group @container relative h-full overflow-hidden rounded-2xl border border-border/60 bg-card px-1.5 pb-3 pt-4 text-center transition-colors duration-300 hover:border-primary/60 sm:px-3">
              <span
                aria-hidden="true"
                className="cap-spot pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <TileIcon tech={t} id={`${t.icon}-${i}`} />
              <figcaption className="relative mt-2.5 font-mono text-[min(0.8rem,15cqw)] uppercase leading-tight tracking-[0.02em] text-muted-foreground transition-colors group-hover:text-accent">
                {t.short ?? t.label}
              </figcaption>
            </SpotFigure>
          </Magnetic>
        </li>
      ))}
    </InView>
  );
}
