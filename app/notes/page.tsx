import { notes } from "@/content/notes";
import type { NoteCategory } from "@/content/types";
import { buildMetadata } from "@/lib/seo";
import { getReadingTimes } from "@/lib/markdown/load";
import { categorySlug } from "@/components/notes/categories";
import { DocLayout } from "@/components/ui/DocLayout";
import { Reveal } from "@/components/motion/Reveal";
import { NoteCard } from "@/components/notes/NoteCard";
import { NotesBrowser, type NotesGroup } from "@/components/notes/NotesBrowser";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";

const lede =
  "Technical articles on React Native, Expo, React, Firebase, mobile ads, Node.js backends and shipping apps to the stores: how things work, how to build them, and what tends to go wrong.";

export const metadata = buildMetadata({
  title: "Engineering Notes",
  description:
    "Technical articles on React Native, Expo, React, Firebase, mobile ads, Node.js and app releases: architecture, code and common pitfalls.",
  path: "/notes",
});

/** Categories in the order their first article appears in content/notes.ts. */
const categories = [...new Set(notes.map((n) => n.category))] as NoteCategory[];

export default function NotesPage() {
  const minutes = getReadingTimes();

  const groups: NotesGroup[] = categories.map((category) => {
    const slug = categorySlug(category);
    const inCategory = notes.filter((n) => n.category === category);
    return {
      slug,
      name: category,
      count: inCategory.length,
      content: (
        <section aria-labelledby={`cat-${slug}`} className="rule-t pt-8">
          <h2 id={`cat-${slug}`} className="flex items-baseline gap-3 text-2xl font-extrabold">
            {category}
            <span aria-hidden="true" className="mono-label font-normal text-muted-foreground">
              {String(inCategory.length).padStart(2, "0")}
            </span>
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inCategory.map((note, i) => (
              <Reveal as="li" key={note.slug} y={16} duration={0.45} delay={(i % 3) * 0.06} className="grid">
                <NoteCard note={note} number={notes.indexOf(note) + 1} minutes={minutes[note.slug]} />
              </Reveal>
            ))}
          </ul>
        </section>
      ),
    };
  });

  return (
    <DocLayout
      className="max-w-6xl"
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Notes" }]}
      eyebrow={`${notes.length} ARTICLES · ${categories.length} TOPICS`}
      title="Engineering Notes"
      dek={lede}
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Engineering Notes", path: "/notes" },
        ]}
      />
      <div className="mt-12">
        <NotesBrowser groups={groups} total={notes.length} />
      </div>
    </DocLayout>
  );
}
