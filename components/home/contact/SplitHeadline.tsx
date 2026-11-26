"use client";

import { Fragment, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";

/**
 * h3 whose lines reveal character by character (reference split text; line 2
 * starts 350ms later). The whole sentence stays readable to assistive tech.
 */
export function SplitHeadline({ lines, className }: { lines: string[]; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useInViewAttribute(ref, { amount: 0.4, once: true });
  return (
    <h3 ref={ref} className={cn("ctc-split", className)}>
      <span className="sr-only">{lines.join(" ")}</span>
      {lines.map((line, li) => {
        let c = 0;
        return (
          <span key={li} aria-hidden="true" className="block" style={{ "--start": `${li * 350}ms` } as CSSProperties}>
            {line.split(" ").map((word, wi) => (
              <Fragment key={wi}>
                {wi > 0 && " "}
                <span className="inline-block whitespace-nowrap">
                  {[...word].map((ch, ci) => (
                    <span key={ci} className="ctc-char" style={{ "--c": c++ } as CSSProperties}>
                      {ch}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </span>
        );
      })}
    </h3>
  );
}
