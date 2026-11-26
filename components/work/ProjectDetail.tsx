import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/content/types";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { TechChip } from "@/components/ui/TechChip";
import { proseLink } from "@/components/doc/link-styles";
import { cn } from "@/lib/utils";
import { ProjectCover } from "./ProjectCover";
import { projectLinks } from "./project-links";

/**
 * Project case study (reference Template A): breadcrumb, eyebrow, h1, dek,
 * chips, cover, ruled sections, link row and related projects. Renders
 * <main id="main"> through DocLayout.
 */
export function ProjectDetail({
  project,
  number,
  total,
  related,
}: {
  project: Project;
  /** 1-based position in the full project list. */
  number: number;
  total: number;
  related: Project[];
}) {
  const links = projectLinks(project);
  // Missing screenshots alone don't make the write-up incomplete (no Screenshots section renders then).
  const pending = project.needsVerification.some((k) => k !== "screenshots");

  return (
    <DocLayout
      // Reference breadcrumb: the slug, lowercase with spaces ("Home / Work / task manager").
      breadcrumb={[
        { label: "Home", href: "/" },
        { label: "Work", href: "/works" },
        { label: project.slug.replace(/-/g, " ") },
      ]}
      eyebrow="PROJECT CASE STUDY"
      title={project.title}
      titleMaxCh={22}
      dek={project.tagline}
      dekClassName="mt-7 text-lg md:text-xl md:leading-7"
    >
      <ul aria-label="Technologies used" className="mt-7 flex flex-wrap gap-2">
        {project.tags.map((t) => (
          <TechChip key={t} as="li">
            {t}
          </TechChip>
        ))}
      </ul>

      {/* Owner image when supplied, otherwise the generated typographic cover (abstract, no fake app UI). */}
      <ProjectCover project={project} number={number} total={total} priority className="mt-12" />

      <DocSection id="overview" title="Overview">
        <p className="mt-4 leading-relaxed text-muted-foreground">{project.verifiedDescription}</p>
        {pending && <p className="mono-label mt-4 text-muted-foreground">More details coming soon.</p>}
      </DocSection>

      <DocSection id="role" title="Role" className="mt-12">
        <p className="mt-4 leading-relaxed text-muted-foreground">{project.role}</p>
        <dl className="mono-label mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-muted-foreground">CONTEXT</dt>
          <dd>{project.context}</dd>
          <dt className="text-muted-foreground">CATEGORY</dt>
          <dd>{project.category}</dd>
          {project.year !== null && (
            <>
              <dt className="text-muted-foreground">YEAR</dt>
              <dd>{project.year}</dd>
            </>
          )}
        </dl>
      </DocSection>

      {project.highlights.length > 0 && (
        <DocSection id="highlights" title="Highlights" className="mt-12">
          <ul className="mt-5 list-disc space-y-2.5 pl-6 leading-relaxed text-muted-foreground marker:text-primary">
            {project.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </DocSection>
      )}

      {project.screenshots.length > 0 && (
        <DocSection id="screenshots" title="Screenshots" className="mt-12">
          <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
            {project.screenshots.map((src, i) => (
              <li key={src} className="relative aspect-[9/19.5] overflow-hidden border border-border bg-card">
                <Image
                  src={src}
                  alt={`${project.title} screenshot ${i + 1}`}
                  fill
                  sizes="(min-width: 768px) 320px, 45vw"
                  className="object-contain"
                />
              </li>
            ))}
          </ul>
        </DocSection>
      )}

      <nav aria-label="Project links" className="rule-t mt-14 flex flex-wrap items-center gap-5 pt-8">
        {links.map((l) => (
          <ExternalLink
            key={l.href}
            href={l.href}
            className="gap-2 font-semibold text-accent hover:underline"
            iconClassName="size-4"
          >
            {l.kind === "repo" && l.label === "GitHub" ? "View source on GitHub" : l.label}
          </ExternalLink>
        ))}
        <Link
          href="/works"
          className="inline-flex min-h-11 items-center text-muted-foreground hover:text-accent"
        >
          All work
        </Link>
      </nav>

      {related.length > 0 && (
        <aside aria-labelledby="related-title" className="rule-t mt-14 pt-8">
          <h2 id="related-title" className="text-xl font-bold">
            Related projects
          </h2>
          <ul>
            {related.map((p) => (
              <li key={p.slug} className="mt-4">
                <Link href={`/works/${p.slug}`} className={cn(proseLink, "inline-flex min-h-11 items-center")}>
                  {p.title}
                </Link>
                <span className="text-muted-foreground"> · {p.tagline}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </DocLayout>
  );
}
