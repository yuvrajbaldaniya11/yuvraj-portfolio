import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type { EngineeringNote } from "@/content/types";
import { formatReadingTime } from "@/lib/markdown/parse";
import { cn } from "@/lib/utils";

/**
 * Article card for /notes (square, 1px border, accent perimeter trace on
 * hover/focus like the work cards). The title link is stretched over the
 * whole card, so the card is one tab stop. The trace uses pathLength="1", so
 * it needs no measuring script; touch devices get `data-trace` while the card
 * is in view (set by NotesBrowser).
 */
export function NoteCard({
  note,
  number,
  minutes,
  headingLevel = 3,
  className,
}: {
  note: EngineeringNote;
  /** 1-based position in the full list (ghost number). */
  number: number;
  minutes: number | null;
  headingLevel?: 2 | 3;
  className?: string;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const titleId = `note-card-${note.slug}`;
  const readingTime = formatReadingTime(minutes);
  return (
    <article
      aria-labelledby={titleId}
      data-note-card=""
      className={cn(
        "wc-card group/card relative flex h-full flex-col overflow-hidden border border-border bg-card p-6 transition-[border-color] duration-200 hover:border-primary/60 md:p-7",
        className,
      )}
    >
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <rect
          className="wc-trace"
          x="0.5"
          y="0.5"
          width="99.6%"
          height="99.6%"
          fill="none"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          pathLength={1}
          style={{ "--len": 1 } as CSSProperties}
        />
      </svg>
      <span
        aria-hidden="true"
        className="ghost-num pointer-events-none absolute -top-2 right-3 select-none text-[4.5rem] leading-none opacity-[0.07]! md:text-[5.5rem]"
      >
        {String(number).padStart(2, "0")}
      </span>

      <p className="mono-label relative pr-14 uppercase text-accent">{note.category}</p>
      <Heading id={titleId} className="mt-3 text-xl font-extrabold leading-snug tracking-tight stretch-106">
        <Link
          href={`/notes/${note.slug}`}
          className="transition-colors after:absolute after:inset-0 after:z-10 after:content-[''] group-hover/card:text-accent focus-visible:outline-none"
        >
          {note.title}
        </Link>
      </Heading>
      <p className="relative mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{note.summary}</p>
      <ul aria-label="Tags" className="mono-label relative mt-5 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
        {note.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="mono-label relative mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-muted-foreground">
        {readingTime ? (
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-3.5" />
            {readingTime}
          </span>
        ) : (
          <span>In progress</span>
        )}
        <span aria-hidden="true" className="inline-flex items-center gap-1.5 text-accent">
          Read
          <ArrowRight className="size-3.5 transition-transform group-hover/card:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}
