import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, ListTree } from "lucide-react";
import type { EngineeringNote } from "@/content/types";
import type { NoteBody } from "@/lib/markdown/load";
import { formatReadingTime } from "@/lib/markdown/parse";
import { MarkdownBody } from "@/lib/markdown/render";
import { proseLink } from "@/components/doc/link-styles";
import { DocLayout } from "@/components/ui/DocLayout";
import { TechChip } from "@/components/ui/TechChip";
import { cn } from "@/lib/utils";
import { ArticleToc } from "./ArticleToc";
import { categoryHref } from "./categories";

/**
 * Engineering note article (reference Template A, article variant):
 * breadcrumb, category eyebrow, h1 (24ch), summary lede, tags and reading
 * time, then the Markdown body in a 68ch column with an "On this page" list
 * (inline, collapsible below xl; sticky beside the body from xl), and
 * previous/next, "More in <category>" and "All notes" links at the end.
 */
export function ArticleView({
  note,
  body,
  prev,
  next,
  related,
}: {
  note: EngineeringNote;
  body: NoteBody | null;
  prev: EngineeringNote | null;
  next: EngineeringNote | null;
  related: EngineeringNote[];
}) {
  const readingTime = formatReadingTime(body?.stats.minutes);
  const toc = body?.toc ?? [];

  return (
    <DocLayout
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Notes", href: "/notes" }, { label: note.title }]}
      eyebrow={
        <Link href={categoryHref(note.category)} className="art-eyebrow-link uppercase">
          {note.category}
        </Link>
      }
      title={note.title}
      titleMaxCh={24}
      dek={note.summary}
      dekClassName="mt-7 max-w-[65ch] text-lg md:text-xl md:leading-7"
    >
      <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
        <ul aria-label="Tags" className="flex flex-wrap gap-2">
          {note.tags.map((t) => (
            <TechChip key={t} as="li">
              {t}
            </TechChip>
          ))}
        </ul>
        {readingTime && (
          <p className="mono-label inline-flex items-center gap-1.5 text-muted-foreground">
            <Clock aria-hidden="true" className="size-3.5" />
            {readingTime}
          </p>
        )}
      </div>

      <div className="art-layout rule-t mt-12 pt-9">
        <div className="min-w-0">
          {toc.length > 1 && (
            <details className="art-toc-inline">
              <summary>
                <ListTree aria-hidden="true" className="size-4 text-accent" />
                <span>On this page</span>
                <span className="mono-label ml-auto text-muted-foreground">{toc.length} sections</span>
              </summary>
              <ol>
                {toc.map((it) => (
                  <li key={it.id}>
                    <a href={`#${it.id}`} className="art-toc-link">
                      {it.text}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
          )}
          <div className="art-prose">
            {body ? (
              <MarkdownBody blocks={body.blocks} />
            ) : (
              <p className="mono-label text-muted-foreground">This article is being written. Check back soon.</p>
            )}
          </div>
        </div>
        {toc.length > 1 && (
          <div className="art-toc-aside">
            <ArticleToc items={toc} />
          </div>
        )}
      </div>

      {(prev || next) && (
        <nav aria-label="More articles" className="rule-t mt-16 grid gap-4 pt-8 sm:grid-cols-2">
          {prev ? <PagerLink note={prev} dir="prev" /> : <span className="hidden sm:block" />}
          {next && <PagerLink note={next} dir="next" />}
        </nav>
      )}

      {related.length > 0 && (
        <aside aria-labelledby="related-title" className="rule-t mt-14 pt-8">
          <h2 id="related-title" className="text-xl font-bold">
            More in {note.category}
          </h2>
          <ul>
            {related.map((n) => (
              <li key={n.slug} className="mt-4">
                <Link href={`/notes/${n.slug}`} className={cn(proseLink, "inline-flex min-h-11 items-center")}>
                  {n.title}
                </Link>
                <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground">{n.summary}</p>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <div className="rule-t mt-14 pt-8">
        <Link
          href="/notes"
          className="mono-label inline-flex min-h-11 items-center gap-2 uppercase text-muted-foreground transition-colors hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          All notes
        </Link>
      </div>
    </DocLayout>
  );
}

function PagerLink({ note, dir }: { note: EngineeringNote; dir: "prev" | "next" }) {
  const Icon = dir === "prev" ? ArrowLeft : ArrowRight;
  return (
    <Link
      href={`/notes/${note.slug}`}
      rel={dir}
      className={cn(
        "group/pager flex flex-col gap-2 border border-border bg-card p-5 transition-colors hover:border-primary/60 md:p-6",
        dir === "next" && "sm:col-start-2 sm:items-end sm:text-right",
      )}
    >
      <span className="mono-label inline-flex items-center gap-1.5 uppercase text-muted-foreground">
        {dir === "prev" && <Icon aria-hidden="true" className="size-3.5 transition-transform group-hover/pager:-translate-x-0.5" />}
        {dir === "prev" ? "Previous" : "Next"}
        {dir === "next" && <Icon aria-hidden="true" className="size-3.5 transition-transform group-hover/pager:translate-x-0.5" />}
      </span>
      <span className="font-bold leading-snug transition-colors group-hover/pager:text-accent">{note.title}</span>
    </Link>
  );
}
