"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid } from "lucide-react";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { Stagger } from "@/components/motion/Stagger";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";
import { TechChip } from "@/components/ui/TechChip";
import { ScreenFan } from "./ScreenFan";
import { previewTrio } from "./PhoneScreen";

export type WorkCardProps = {
  project: Project;
  /** 0-based position; drives the "P·01" label, ghost number and entrance delay. */
  index: number;
  /** Number of cards in the list (screen-reader position, label width). */
  total: number;
  /** Optional "Details" button (e.g. opens a modal). Hidden when omitted. */
  onDetails?: () => void;
  /** Lead card: larger title. */
  lead?: boolean;
  /** Grid placement classes (col-span…). */
  className?: string;
};

const OUT_BACK = "cubic-bezier(0.34, 1.56, 0.64, 1)";

/**
 * Project card (square corners): ghost number, P·NN label, title, tagline,
 * description, tech chips, actions. Hover/focus traces a 2px accent border
 * around the card; on touch screens the trace draws while the card is in view.
 * Enters with fade + 24px rise (.55s, stagger .08) every time it scrolls in.
 */
export function WorkCard({ project, index, total, onDetails, lead = false, className }: WorkCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const rectRef = useRef<SVGRectElement>(null);
  useInViewAttribute(ref, { amount: 0.2, once: false });

  // Measure the rect perimeter for the dash trace; keep it in sync with size.
  useEffect(() => {
    const card = cardRef.current;
    const rect = rectRef.current;
    if (!card || !rect) return;
    const measure = () => {
      // Throws while the card is not rendered (display:none or a skipped cv-auto section).
      try {
        rect.style.setProperty("--len", String(Math.ceil(rect.getTotalLength())));
      } catch {}
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => ro.disconnect();
  }, []);

  // Touch devices have no hover: trace while ≥35% of the card is visible.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) card.setAttribute("data-trace", "");
        else card.removeAttribute("data-trace");
      },
      { threshold: 0.35 },
    );
    io.observe(card);
    return () => io.disconnect();
  }, []);

  const pad = Math.max(2, String(total).length);
  const num = String(index + 1).padStart(pad, "0");
  const titleId = `work-${project.slug}-title`;

  return (
    <div
      ref={ref}
      data-reveal=""
      style={
        {
          "--reveal-y": "24px",
          "--reveal-duration": "0.55s",
          "--reveal-delay": `${(index % 4) * 0.08}s`,
        } as CSSProperties
      }
      // Inline-size container: the card's padding follows its own width, not the viewport.
      className={cn("@container", className)}
    >
      <article
        ref={cardRef}
        aria-labelledby={titleId}
        className={cn(
          "wc-card",
          "group/card relative flex h-full flex-col overflow-hidden border border-border bg-card p-7 transition-[color,background-color,border-color] duration-200 hover:border-primary/60 active:border-primary/60 md:@min-[420px]:p-9",
        )}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          <rect
            ref={rectRef}
            className="wc-trace"
            x="0.5"
            y="0.5"
            width="99.6%"
            height="99.6%"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2"
          />
        </svg>
        <span
          aria-hidden="true"
          className="ghost-num pointer-events-none absolute -top-2 right-3 select-none text-[5.5rem] leading-none opacity-[0.07]! md:text-[7rem]"
        >
          {num}
        </span>

        {/* Apps with real screens get a strip of three phones peeking up from
            the bottom of a panel in the app's colour. */}
        {previewTrio(project) && (
          <div
            className="screen-panel relative -mx-7 -mt-7 mb-7 h-44 overflow-hidden border-b border-border md:@min-[420px]:-mx-9 md:@min-[420px]:-mt-9 md:@min-[420px]:mb-9 md:@min-[420px]:h-52"
            style={{ "--tint": project.tint } as CSSProperties}
          >
            <ScreenFan project={project} className="absolute inset-x-0 top-8 mx-auto max-w-[380px] px-6" sizes="130px" />
          </div>
        )}

        <span className="mono-label relative text-accent">
          P·{num}
          <span className="sr-only"> of {total}</span>
        </span>
        <h3
          id={titleId}
          className={cn(
            "relative mt-3 font-extrabold tracking-tight stretch-106",
            lead ? "text-2xl md:text-[2rem] md:leading-[2rem]" : "text-xl",
          )}
        >
          {project.title}
        </h3>
        <p className="relative mt-1.5 text-sm font-medium text-foreground/80">{project.tagline}</p>
        <p className="relative mt-3 max-w-[64ch] flex-1 text-sm leading-relaxed text-muted-foreground">
          {project.verifiedDescription}
        </p>

        {project.tags.length > 0 && (
          <Stagger
            as="ul"
            itemAs="li"
            className="relative mt-5 flex flex-wrap gap-1.5"
            itemClassName="inline-flex"
            step={0.04}
            y={10}
            scale={0.9}
            duration={0.45}
            ease={OUT_BACK}
            amount={0.4}
            once={false}
          >
            {project.tags.map((tag) => (
              <TechChip key={tag}>{tag}</TechChip>
            ))}
          </Stagger>
        )}

        <div className="relative mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            href={`/works/${project.slug}`}
            className="btn-push inline-flex items-center gap-1.5 rounded-full border border-primary/50 px-5 py-3 text-sm font-semibold text-accent hover:border-primary"
          >
            Case study
            <span className="sr-only">: {project.title}</span>
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
          {onDetails && (
            <button
              type="button"
              onClick={onDetails}
              className="btn-push inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm font-semibold transition-colors hover:border-primary/70 hover:text-accent"
            >
              <LayoutGrid aria-hidden="true" className="size-4" />
              Details
              <span className="sr-only">: {project.title}</span>
            </button>
          )}
          {project.liveUrl && <OutLink href={project.liveUrl} label="Live demo" title={project.title} />}
          {project.repoUrls.map((repo) => (
            <OutLink
              key={repo.href}
              href={repo.href}
              label={project.repoUrls.length === 1 ? "GitHub" : repo.label}
              title={project.title}
            />
          ))}
        </div>
      </article>
    </div>
  );
}

function OutLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-accent"
    >
      {label}
      <span className="sr-only"> for {title} (opens in new tab)</span>
      <ArrowUpRight
        aria-hidden="true"
        className="size-4 transition-transform group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5"
      />
    </a>
  );
}
