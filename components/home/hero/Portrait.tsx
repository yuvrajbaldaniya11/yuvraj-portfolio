import Image from "next/image";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

const corner = "absolute z-10 h-6 w-6 border-primary/70 transition-colors duration-500 group-hover:border-primary";

const initials = `${site.firstName[0]}${site.lastName[0]}`;

/**
 * Hero portrait frame: offset accent border (shifts in on hover), four corner
 * brackets, and the photo at the full width of its column so it lines up with
 * the card beneath it.
 *
 * The photo is shown in colour. A green scan passes down it twice on load and
 * then rests (bounded motion, as with the handwritten name); on a pointer
 * device hovering eases the image to 1.055 inside the frame and lifts the
 * brackets and glow to full accent. With no `site.portrait` it falls back to a
 * monogram on a faint grid.
 */
export function Portrait({ className }: { className?: string }) {
  return (
    <figure className={cn("w-full", className)}>
      <div className="group relative">
        <span
          aria-hidden="true"
          className="absolute inset-0 translate-x-3 translate-y-3 border border-primary/40 transition-transform duration-500 group-hover:translate-x-2 group-hover:translate-y-2"
        />
        <span aria-hidden="true" className={cn(corner, "-left-2 -top-2 border-l-2 border-t-2")} />
        <span aria-hidden="true" className={cn(corner, "-right-2 -top-2 border-r-2 border-t-2")} />
        <span aria-hidden="true" className={cn(corner, "-bottom-2 -left-2 border-b-2 border-l-2")} />
        <span aria-hidden="true" className={cn(corner, "-bottom-2 -right-2 border-b-2 border-r-2")} />
        {site.portrait ? (
          // overflow-hidden keeps the hover zoom inside the frame; the corner
          // brackets sit outside it, so they are not clipped.
          <div className="relative overflow-hidden">
            <Image
              src={site.portrait}
              alt={site.name}
              width={1000}
              height={1000}
              preload
              sizes="(min-width: 1024px) 34vw, 92vw"
              className="portrait-img relative block aspect-square w-full object-cover contrast-[1.04]"
            />
            <span aria-hidden="true" className="portrait-scan" />
            {/* Accent glow, hover only (a transition, so no animation to restart). */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
              style={{
                backgroundImage:
                  "radial-gradient(120% 90% at 50% 100%, hsl(var(--primary) / 0.22), transparent 62%)",
              }}
            />
          </div>
        ) : (
          <Monogram />
        )}
      </div>
      <figcaption className="mono-label mt-4 flex justify-between text-muted-foreground">
        <span>
          {site.city.toUpperCase()} · {site.timezoneShort}
        </span>
        <span>EST. {site.careerStart}</span>
      </figcaption>
    </figure>
  );
}

function Monogram() {
  return (
    <div
      role="img"
      aria-label={`${site.name} monogram`}
      className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-card"
    >
      {/* Grid + scanlines */}
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--border)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)) 1px, transparent 1px)",
          backgroundSize: "2rem 2rem",
          backgroundPosition: "-1px -1px",
        }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, hsl(var(--foreground) / 0.035) 0 1px, transparent 1px 4px)",
        }}
      />
      {/* Accent wash fades in on hover (muted → accent) */}
      <span
        aria-hidden="true"
        className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        style={{ backgroundImage: "radial-gradient(circle at 50% 50%, hsl(var(--primary) / 0.16), transparent 62%)" }}
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative select-none text-[6.5rem] font-extrabold leading-none tracking-tight text-transparent lg:text-[7.5rem]",
          "[-webkit-text-stroke:2px_hsl(var(--muted-foreground)/0.7)] [font-stretch:125%]",
          "transition-[-webkit-text-stroke-color,text-shadow] duration-700",
          "group-hover:[-webkit-text-stroke-color:hsl(var(--primary))] group-hover:[text-shadow:0_0_28px_hsl(var(--primary)/0.45)]",
        )}
      >
        {initials}
      </span>
    </div>
  );
}
