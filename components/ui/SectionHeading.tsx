import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { DrawUnderline } from "@/components/motion/DrawUnderline";
import { OutlinedNumber } from "@/components/motion/OutlinedNumber";
import { SkewOnScroll } from "@/components/motion/SkewOnScroll";

/**
 * Home section heading block: outlined number + display h2 (skews with scroll
 * velocity) + hand-drawn underline, optional muted subtitle. Give the section
 * `aria-labelledby={titleId}`.
 *
 * @example
 * <section id="experience" aria-labelledby="experience-title" className="rule-t py-20 md:py-28">
 *   <div>   (home <main> is the container)
 *     <SectionHeading number={1} title="Experience" titleId="experience-title" subtitle="…" />
 */
export function SectionHeading({
  number,
  title,
  titleId,
  subtitle,
  className,
}: {
  number: number;
  title: ReactNode;
  titleId?: string;
  subtitle?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-12 md:mb-16", className)}>
      <div className="flex items-center gap-4 md:gap-6">
        <OutlinedNumber label={String(number).padStart(2, "0")} />
        <SkewOnScroll>
          <div>
            <h2 id={titleId} className="display-lg">
              {title}
            </h2>
            <DrawUnderline />
          </div>
        </SkewOnScroll>
      </div>
      {subtitle && <p className="mt-4 max-w-2xl text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
