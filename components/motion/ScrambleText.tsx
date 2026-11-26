"use client";

import { useScrambleText, type ScrambleOptions } from "./useScrambleText";

/**
 * Visual scramble cycle (aria-hidden) plus the full phrase list once as
 * screen-reader text. Pass a stable (module-level) `phrases` array.
 */
export function ScrambleText({
  phrases,
  className,
  ...options
}: { phrases: readonly string[]; className?: string } & ScrambleOptions) {
  const ref = useScrambleText<HTMLSpanElement>(phrases, options);
  return (
    <>
      <span ref={ref} aria-hidden="true" className={className}>
        {phrases[0]}
      </span>
      <span className="sr-only">{phrases.join(". ")}</span>
    </>
  );
}
