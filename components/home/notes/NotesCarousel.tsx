"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, NotebookPen } from "lucide-react";
import type { EngineeringNote } from "@/content/types";
import { formatReadingTime } from "@/lib/markdown/parse";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";
import { prefersReducedMotion } from "@/components/motion/useReducedMotionPref";
import { NoteCover } from "./NoteCover";

const pad = (n: number) => String(n).padStart(2, "0");

const navBtn =
  "inline-flex size-11 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary aria-disabled:pointer-events-none aria-disabled:opacity-30 sm:size-10";

/**
 * Scroll-snap carousel of featured Engineering Notes articles (reference
 * Writing carousel): counter, prev/next by 85% of the width, clip-path wipe on
 * entry. Each card links to its article (title link stretched over the card).
 */
export function NotesCarousel({
  notes,
  minutes,
}: {
  notes: EngineeringNote[];
  /** Reading time per slug (null while an article file is missing). */
  minutes: Record<string, number | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ index: 0, atStart: true, atEnd: false });
  useInViewAttribute(ref, { amount: 0.08, once: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      const card = el.querySelector<HTMLElement>("article");
      const step = card ? card.offsetWidth + 16 : el.clientWidth;
      const next = {
        index: Math.min(notes.length - 1, Math.round(el.scrollLeft / step)),
        atStart: el.scrollLeft <= 8,
        atEnd: el.scrollLeft >= max - 8,
      };
      setState((prev) =>
        prev.index === next.index && prev.atStart === next.atStart && prev.atEnd === next.atEnd ? prev : next,
      );
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [notes.length]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    if ((dir < 0 && state.atStart) || (dir > 0 && state.atEnd)) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-3">
        <span className="mono-label text-muted-foreground">
          <span aria-hidden="true">
            {pad(state.index + 1)} / {pad(notes.length)}
          </span>
          <span className="sr-only" aria-live="polite">
            Note {state.index + 1} of {notes.length}
          </span>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-disabled={state.atStart || undefined}
            aria-label="Previous notes"
            aria-controls="notes-track"
            className={navBtn}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-disabled={state.atEnd || undefined}
            aria-label="Next notes"
            aria-controls="notes-track"
            className={navBtn}
          >
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        id="notes-track"
        role="region"
        aria-roledescription="carousel"
        aria-label="Notes carousel"
        tabIndex={0}
        className="nts-track -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:scroll-px-0 md:px-0"
      >
        {notes.map((note, i) => {
          const readingTime = formatReadingTime(minutes[note.slug]);
          return (
            <article
              key={note.slug}
              aria-labelledby={`note-${note.slug}`}
              className="nts-card group relative flex w-[82%] shrink-0 snap-start flex-col overflow-hidden border border-border bg-card transition-colors focus-within:border-primary/60 hover:border-primary/60 sm:w-[47%] lg:w-[31.8%]"
              style={{ "--i": i } as CSSProperties}
            >
              <div className="relative aspect-video overflow-hidden bg-secondary">
                <div className="nts-thumb size-full">
                  <div className="size-full grayscale-[35%] transition-[filter] duration-500 group-hover:grayscale-0">
                    <NoteCover index={i} tags={note.tags} />
                  </div>
                </div>
                <span className="mono-label absolute right-3 top-3 border border-border bg-background/85 px-2.5 py-1 backdrop-blur">
                  ARTICLE
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <div className="mono-label mb-3 flex items-start gap-1.5 uppercase text-muted-foreground">
                  <NotebookPen className="mt-[0.2em] size-3 shrink-0" aria-hidden="true" />
                  {note.category}
                </div>
                <h3
                  id={`note-${note.slug}`}
                  className="stretch-106 text-lg font-extrabold leading-snug tracking-tight transition-colors group-hover:text-accent"
                >
                  <Link
                    href={`/notes/${note.slug}`}
                    className="after:absolute after:inset-0 after:z-10 after:content-['']"
                  >
                    {note.title}
                  </Link>
                </h3>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-muted-foreground">{note.summary}</p>
                <ul className="mono-label mt-4 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground" aria-label="Tags">
                  {note.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <span aria-hidden="true" className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-accent">
                    Read article
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  {readingTime && (
                    <span className="mono-label inline-flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {readingTime}
                    </span>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
