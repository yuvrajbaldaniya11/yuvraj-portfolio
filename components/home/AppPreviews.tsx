"use client";

import { createRef, useMemo, type CSSProperties, type RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";
import { TechIcon } from "@/components/home/capabilities/TechIcon";
import { TechChip } from "@/components/ui/TechChip";
import { AppMark } from "@/components/work/AppMark";
import { ScreenFan } from "@/components/work/ScreenFan";
import { screenCounts } from "@/components/work/PhoneScreen";

/** Header height plus a little air: where each card sticks on lg screens. */
const STICK_TOP = 96;

/**
 * App previews: one card per showcased app, stacked. From lg each card sticks
 * under the header and the next one slides over it; the covered card shrinks
 * to 94% and dims (scroll-linked, so it tracks the scrollbar exactly). Left:
 * logo, status, copy, tech and links. Right: the app's own colour with three
 * real screens fanned out (ScreenFan). Below lg the cards simply stack, screens
 * first. Reduced motion keeps the stack but drops the shrink and dim.
 */
export function AppPreviews({ projects }: { projects: Project[] }) {
  const refs = useMemo(() => projects.map(() => createRef<HTMLLIElement>()), [projects]);
  return (
    <ol aria-label="App previews" className="flex flex-col gap-6 lg:gap-8">
      {projects.map((p, i) => (
        <PreviewCard
          key={p.slug}
          ref={refs[i]}
          next={refs[i + 1] ?? refs[i]}
          project={p}
          index={i}
          total={projects.length}
          last={i === projects.length - 1}
        />
      ))}
    </ol>
  );
}

function PreviewCard({
  ref,
  next,
  project,
  index,
  total,
  last,
}: {
  ref: RefObject<HTMLLIElement | null>;
  /** The card that will cover this one. */
  next: RefObject<HTMLLIElement | null>;
  project: Project;
  index: number;
  total: number;
  last: boolean;
}) {
  const reduced = useReducedMotionPref();
  // Measured on the NEXT card: a stuck element reports its stuck position, so
  // this card's own offsets never move; the next one is still in normal flow
  // while it travels up. 0 as it enters the viewport, 1 once it has reached
  // the sticky line and covers this card.
  const { scrollYProgress } = useScroll({
    target: next,
    offset: ["start end", `start ${STICK_TOP}px`],
  });
  const still = last || reduced;
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [1, 0.94]);
  const shade = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [0, 0.35]);

  const num = String(index + 1).padStart(2, "0");
  const titleId = `preview-${project.slug}-title`;
  const live = project.storeStatus === "live";
  const store = project.storeUrls.playStore ?? project.storeUrls.appStore;

  return (
    <li ref={ref} className="lg:sticky" style={{ top: STICK_TOP }}>
      <m.article
        aria-labelledby={titleId}
        style={{ scale }}
        className="group/preview relative grid origin-top overflow-hidden border border-border bg-card lg:min-h-[min(680px,calc(100svh-140px))] lg:grid-cols-[0.85fr_1.15fr]"
      >
        <m.div
          aria-hidden="true"
          style={{ opacity: shade }}
          className="pointer-events-none absolute inset-0 z-20 bg-black"
        />

        <div className="relative flex flex-col justify-between gap-8 p-7 md:p-10">
          <div>
            <div className="flex items-center gap-3">
              <AppMark project={project} />
              <p className="mono-label flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-accent">
                  A·{num}
                  <span className="sr-only"> of {total}</span>
                </span>
                <span className="uppercase text-muted-foreground">{project.category}</span>
                <span className={cn("uppercase", live ? "text-accent" : "text-muted-foreground")}>
                  {live ? "Live" : "Incoming"}
                </span>
              </p>
            </div>
            <h3
              id={titleId}
              className="mt-6 text-[clamp(1.9rem,3.4vw,3rem)] font-extrabold leading-[1.02] tracking-tight stretch-106"
            >
              {project.title}
            </h3>
            <p className="mt-3 text-lg font-medium text-foreground/85">{project.tagline}</p>
            <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-muted-foreground">
              {project.verifiedDescription}
            </p>
            <p className="mono-label mt-5 text-muted-foreground">
              {screenCounts(project)}
              {project.screenshotSource === "design"
                ? " · from the design file"
                : project.screenshotSource === "store" && !project.screenshots.some((s) => s.frame === "browser")
                  ? " · from the store listing"
                  : ""}
            </p>
          </div>

          <div>
            <ul aria-label="Technologies" className="flex flex-wrap gap-1.5">
              {project.tags.slice(0, 6).map((t) => (
                <TechChip key={t} as="li">
                  {t}
                </TechChip>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/works/${project.slug}`}
                className="btn-push inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                See every screen
                <span className="sr-only">: {project.title}</span>
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
              {live && store && (
                <a
                  href={store}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-push inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm font-semibold transition-colors hover:border-primary/70 hover:text-accent"
                >
                  <TechIcon icon={project.storeUrls.playStore ? "googlePlay" : "appStore"} className="size-4" />
                  {project.storeUrls.playStore ? "Google Play" : "App Store"}
                  <span className="sr-only"> — {project.title} (opens in new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div
          className="screen-panel order-first flex items-center justify-center px-6 py-12 sm:px-10 lg:order-none"
          style={{ "--tint": project.tint } as CSSProperties}
        >
          <ScreenFan project={project} className="max-w-[600px]" sizes="(min-width: 1024px) 200px, 30vw" />
        </div>
      </m.article>
    </li>
  );
}
