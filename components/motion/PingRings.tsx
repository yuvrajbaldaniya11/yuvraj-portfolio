import { cn } from "@/lib/utils";

/**
 * Two looping ripple rings (scale 1→1.6, opacity .6→0, 1700ms, second offset
 * 850ms). Place inside a `relative rounded-full` element. Hidden under reduced
 * motion. Dark mode keeps the reference border-white/80; light mode uses the
 * accent, since white is invisible on the near-white page.
 */
export function PingRings({ className }: { className?: string }) {
  const ring = cn(
    "pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 light:border-primary/80 opacity-0 animate-ping-ring",
    className,
  );
  return (
    <>
      <span data-ping-ring="" aria-hidden="true" className={ring} />
      <span data-ping-ring="" aria-hidden="true" className={ring} style={{ animationDelay: "850ms" }} />
    </>
  );
}
