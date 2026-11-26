"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, useIsPresent } from "motion/react";
import * as m from "motion/react-m";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import type { Project } from "@/content/types";
import { EASE_OUT_EXPO } from "@/lib/utils";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";
import { projectLinks, projectMeta } from "./project-links";

export type ProjectDetailsModalProps = {
  projects: Project[];
  /** Index of the open project, or null when closed. */
  index: number | null;
  /** Called with the new index when the visitor pages with the buttons or arrow keys. */
  onIndexChange?: (index: number) => void;
  onClose: () => void;
};

const pad = (n: number) => String(n).padStart(2, "0");

// custom = signed slide distance (±60, or 0 under reduced motion).
const slide = {
  enter: (d: number) => ({ opacity: 0, x: d }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: -d }),
};

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const noopSubscribe = () => () => {};

/**
 * Reference "Details" modal: blurred overlay, project carousel that slides
 * ±60px by direction, prev/next + ←/→ (wraps), Escape / overlay click / X to
 * close, body scroll lock, focus trap, and focus returns to the trigger.
 * Rendered in a portal so transformed ancestors can't break `position: fixed`.
 *
 * @example
 * const [open, setOpen] = useState<number | null>(null);
 * <ProjectDetailsModal projects={projects} index={open} onIndexChange={setOpen} onClose={() => setOpen(null)} />
 */
export function ProjectDetailsModal({ projects, index, onIndexChange, onClose }: ProjectDetailsModalProps) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const open = index !== null && projects.length > 0;

  // Return focus to whatever opened the dialog once it closes. A layout effect
  // captures the trigger before the dialog focuses its close button (passive
  // effect); focus is restored on close and again once the exit animation ends.
  const triggerRef = useRef<HTMLElement | null>(null);
  const restoreFocus = useCallback(() => {
    const el = triggerRef.current;
    if (el && el.isConnected && !el.closest("[role=dialog]")) el.focus({ preventScroll: true });
  }, []);
  useLayoutEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    return restoreFocus;
  }, [open, restoreFocus]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence onExitComplete={restoreFocus}>
      {open && (
        <DetailsDialog
          key="project-details"
          projects={projects}
          startIndex={index}
          onIndexChange={onIndexChange}
          onClose={onClose}
        />
      )}
    </AnimatePresence>,
    document.body,
  );
}

function DetailsDialog({
  projects,
  startIndex,
  onIndexChange,
  onClose,
}: {
  projects: Project[];
  startIndex: number;
  onIndexChange?: (index: number) => void;
  onClose: () => void;
}) {
  const [[current, dir], setState] = useState<[number, number]>([startIndex, 0]);
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const baseId = useId();
  const total = projects.length;
  const project = projects[current];
  const titleId = `${baseId}-title-${project.slug}`;
  const descId = `${baseId}-desc-${project.slug}`;

  const step = useCallback(
    (d: number) => {
      setState(([i]) => [(i + d + total) % total, d]);
    },
    [total],
  );

  const reduced = useReducedMotionPref();
  const offset = reduced ? 0 : dir >= 0 ? 60 : -60;
  const isPresent = useIsPresent();
  useEffect(() => {
    if (isPresent) closeRef.current?.focus();
  }, [isPresent]);

  useEffect(() => {
    onIndexChange?.(current);
  }, [current, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.key === "Tab") {
        const box = boxRef.current;
        if (!box) return;
        const nodes = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
          (n) => n.offsetParent !== null || n === document.activeElement,
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !box.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !box.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);

    const { body, documentElement } = document;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    return () => {
      window.removeEventListener("keydown", onKey);
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
    };
  }, [onClose, step]);

  const links = projectLinks(project);

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-[4px] md:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className="relative my-auto outline-none w-full max-w-2xl overflow-hidden border border-border bg-card p-7 md:p-9"
      >
        <span
          aria-hidden="true"
          className="ghost-num pointer-events-none absolute -top-2 right-3 select-none text-[5.5rem] leading-none !opacity-[0.07] md:text-[7rem]"
        >
          {pad(current + 1)}
        </span>

        <button
          type="button"
          ref={closeRef}
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 z-10 inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors after:absolute after:-inset-1 after:content-[''] hover:border-primary/60 hover:text-accent"
        >
          <X aria-hidden="true" className="size-4" />
        </button>

        <div className="overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false} custom={offset}>
            <m.div
              key={project.slug}
              custom={offset}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
            >
              <span className="mono-label text-accent">
                P·{pad(current + 1)} / {total}
              </span>
              <h2 id={titleId} className="mt-3 pr-10 text-2xl font-extrabold tracking-tight stretch-106">
                {project.title}
              </h2>
              <p className="mono-label mt-2 uppercase text-muted-foreground">
                {projectMeta(project)}
              </p>
              <p id={descId} className="mt-3 max-w-[64ch] text-sm leading-relaxed text-muted-foreground">
                {project.verifiedDescription}
              </p>
              {project.highlights.length > 0 && (
                <ul className="mt-4 max-w-[64ch] list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground marker:text-primary">
                  {project.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              )}
              <ul aria-label="Technologies" className="mt-5 flex flex-wrap gap-1.5">
                {project.tags.map((t) => (
                  <li key={t} className="tech-chip">
                    {t}
                  </li>
                ))}
              </ul>
            </m.div>
          </AnimatePresence>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous project"
              className="relative inline-flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors after:absolute after:-inset-0.5 after:content-[''] hover:border-primary/60 hover:text-accent"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next project"
              className="relative inline-flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors after:absolute after:-inset-0.5 after:content-[''] hover:border-primary/60 hover:text-accent"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
            <span className="mono-label ml-1 text-muted-foreground" aria-live="polite" aria-atomic="true">
              <span className="sr-only">Project </span>
              {current + 1} / {total}
            </span>
          </div>
          {links.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {links.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
                >
                  {l.label === "GitHub" ? "View on GitHub" : l.label === "Live demo" ? "Open live demo" : l.label}
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                  <span className="sr-only"> (opens in new tab)</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <Link
          href={`/works/${project.slug}`}
          onClick={onClose}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          Read case study
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </m.div>
  );
}
