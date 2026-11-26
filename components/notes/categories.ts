import type { NoteCategory } from "@/content/types";
import { slugify } from "@/lib/markdown/parse";

/** URL value for a category: "React.js & TypeScript" → "reactjs-typescript". */
export function categorySlug(category: NoteCategory) {
  return slugify(category);
}

/** /notes filtered to one category. */
export function categoryHref(category: NoteCategory) {
  return `/notes?category=${categorySlug(category)}`;
}
