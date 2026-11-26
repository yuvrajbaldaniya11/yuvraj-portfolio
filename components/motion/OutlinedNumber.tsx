import { cn } from "@/lib/utils";

/**
 * Outlined section number ("01"): Archivo 800, 1.5px accent stroke at 55%
 * (85% in light mode, where 55% of the dark light-mode accent on the near-white
 * page falls under 3:1), transparent fill. The reference codes a fill wipe that never fires, so the
 * live site only ever shows the outline; this matches that. aria-hidden.
 */
export function OutlinedNumber({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("relative inline-block shrink-0 select-none", className)} aria-hidden="true">
      <span
        className="block text-5xl font-extrabold leading-none text-transparent stretch-110 [--stroke-a:0.55] light:[--stroke-a:0.85] md:text-6xl"
        style={{ WebkitTextStroke: "1.5px hsl(var(--primary) / var(--stroke-a))" }}
      >
        {label}
      </span>
    </span>
  );
}
