import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { notes } from "@/content/notes";
import { outline, parseMarkdown, readingStats, type Block, type ReadingStats } from "./parse";

export type NoteBody = {
  blocks: Block[];
  stats: ReadingStats;
  /** h2 headings for the table of contents. */
  toc: { id: string; text: string }[];
};

const NOTES_DIR = path.join(process.cwd(), "content", "notes");

/**
 * Parsed body of content/notes/<slug>.md, or null while the file does not
 * exist yet. Synchronous file reads complete during prerendering, so pages
 * that use this stay fully static under Cache Components (Next.js caching
 * guide, "Predictable values"); `cache` dedupes the work within one render.
 */
export const getNoteBody = cache((slug: string): NoteBody | null => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const file = path.join(NOTES_DIR, `${slug}.md`);
  if (!existsSync(file)) return null;
  const { blocks } = parseMarkdown(readFileSync(file, "utf8"));
  return { blocks, stats: readingStats(blocks), toc: outline(blocks) };
});

/** Reading time in minutes for every note (null when its file is missing). */
export const getReadingTimes = cache((): Record<string, number | null> =>
  Object.fromEntries(notes.map((n) => [n.slug, getNoteBody(n.slug)?.stats.minutes ?? null])),
);
