import { cn } from "@/lib/utils";
import { TECH_PATHS, type TechIconKey } from "./tech-icons";

/** Filled Simple Icons brand glyph (fill: currentColor). Decorative unless `title` is set. */
export function TechIcon({ icon, className, title }: { icon: TechIconKey; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("size-6 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <path d={TECH_PATHS[icon]} />
    </svg>
  );
}
