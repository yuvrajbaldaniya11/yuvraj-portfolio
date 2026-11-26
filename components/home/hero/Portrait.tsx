import Image from "next/image";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

const corner = "absolute h-6 w-6 border-primary";

const initials = `${site.firstName[0]}${site.lastName[0]}`;

/**
 * Hero portrait frame: offset accent border (shifts in on hover), four corner
 * brackets, grayscale → color on hover over 700ms (always colour where the
 * pointer cannot hover). With no `site.portrait` it shows a
 * monogram on a faint grid that goes from muted to accent on hover.
 */
export function Portrait({ className }: { className?: string }) {
  return (
    <figure className={cn("w-full max-w-[280px] justify-self-center lg:max-w-[360px] lg:justify-self-end", className)}>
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
          <Image
            src={site.portrait}
            alt={site.name}
            width={800}
            height={800}
            preload
            sizes="(min-width: 1024px) 432px, 280px"
            // Touch devices never fire hover, so the colour state would be
            // unreachable on a phone: show the photo in colour there instead.
            className="relative aspect-square w-full object-cover contrast-[1.04] grayscale transition-all duration-700 group-hover:grayscale-0 [@media(hover:none)]:grayscale-0"
          />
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
