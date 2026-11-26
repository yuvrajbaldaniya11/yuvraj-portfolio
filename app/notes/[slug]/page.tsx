import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getNote, notes, notesInCategory } from "@/content/notes";
import type { EngineeringNote } from "@/content/types";
import { site } from "@/content/site";
import { SITE_CARD_PATH, absoluteUrl, buildMetadata } from "@/lib/seo";
import { getNoteBody } from "@/lib/markdown/load";
import { ArticleView } from "@/components/notes/ArticleView";
import { BreadcrumbJsonLd, JsonLd, PERSON_ID, WEBSITE_ID } from "@/components/seo/JsonLd";
import { META_DESCRIPTION_MAX, metaDescription } from "@/components/seo/description";

export function generateStaticParams() {
  return notes.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: PageProps<"/notes/[slug]">) {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) return buildMetadata({ title: "Note not found", path: "/notes", noIndex: true });
  return buildMetadata({
    title: note.title,
    description: noteDescription(note),
    path: `/notes/${note.slug}`,
    type: "article",
  });
}

/** The summary, signed when there is room, fitted to ~155 characters. */
function noteDescription(note: EngineeringNote) {
  const signed = `${note.summary} By ${site.name}.`;
  return metaDescription(signed.length <= META_DESCRIPTION_MAX ? signed : note.summary);
}

export default function NotePage({ params }: PageProps<"/notes/[slug]">) {
  // Same pattern as /works/[slug]: params stay inside Suspense so the route's
  // shared shell is instant; every slug is prerendered by generateStaticParams
  // and unknown slugs get their 404 status from proxy.ts.
  return (
    <Suspense fallback={<main id="main" className="min-h-screen" />}>
      <NoteContent params={params} />
    </Suspense>
  );
}

async function NoteContent({ params }: Pick<PageProps<"/notes/[slug]">, "params">) {
  const { slug } = await params;
  const note = getNote(slug);
  if (!note) notFound();

  const body = getNoteBody(note.slug);
  const index = notes.indexOf(note);
  const path = `/notes/${note.slug}`;
  const url = absoluteUrl(path);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Engineering Notes", path: "/notes" },
          { name: note.title, path },
        ]}
      />
      {/* No datePublished: the articles carry no dates (content/notes.ts). */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TechArticle",
          "@id": `${url}#article`,
          headline: note.title,
          description: note.summary,
          url,
          mainEntityOfPage: url,
          image: absoluteUrl(SITE_CARD_PATH),
          inLanguage: "en",
          articleSection: note.category,
          keywords: note.tags.join(", "),
          ...(body
            ? { wordCount: body.stats.proseWords, timeRequired: `PT${body.stats.minutes}M` }
            : {}),
          author: { "@id": PERSON_ID },
          publisher: { "@id": PERSON_ID },
          isPartOf: { "@id": WEBSITE_ID },
        }}
      />
      <ArticleView
        note={note}
        body={body}
        prev={notes[index - 1] ?? null}
        next={notes[index + 1] ?? null}
        related={notesInCategory(note.category)
          .filter((n) => n.slug !== note.slug)
          .slice(0, 4)}
      />
    </>
  );
}
