import Image from "next/image";
import type { CSSProperties } from "react";
import Link from "next/link";
import type { Project } from "@/content/types";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { TechChip } from "@/components/ui/TechChip";
import { proseLink } from "@/components/doc/link-styles";
import { cn } from "@/lib/utils";
import { ProjectCover } from "./ProjectCover";
import { projectLinks } from "./project-links";
import { PhoneCycler } from "./PhoneCycler";
import { BrowserScreen, PhoneScreen, phoneScreens, screenCounts } from "./PhoneScreen";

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
      {project.screenshots.length > 0 ? (
        // Real screens replace the generated cover.
        <ScreenGallery project={project} />
      ) : (
        <ProjectCover project={project} number={number} total={total} priority className="mt-12" />
      )}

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

/**
 * Screens: the app's colour with its logo and a phone that pages through every
 * screen, then the screens laid out in two scrollable strips, onboarding first
 * and features after, each captioned with what it shows.
 */
function ScreenGallery({ project }: { project: Project }) {
  const source = project.screenshotSource ?? "app";
  const phones = phoneScreens(project);
  const grouped = project.screenshots.some((s) => s.group);
  // Several apps or panels: one strip per group, in content order. Store art is
  // the listing as published: one strip. Otherwise onboarding, then features.
  const groups = (
    grouped
      ? [...new Set(project.screenshots.map((s) => s.group ?? "App"))].map((title) => ({
          id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          title,
          screens: project.screenshots.filter((s) => (s.group ?? "App") === title),
        }))
      : source === "store"
      ? [{ id: "store", title: "Store listing", screens: project.screenshots }]
      : [
          { id: "onboarding", title: "Onboarding", screens: project.screenshots.filter((s) => s.kind === "onboarding") },
          { id: "features", title: "Features", screens: project.screenshots.filter((s) => s.kind === "feature") },
        ]
  ).filter((g) => g.screens.length > 0);

  return (
    <DocSection id="screenshots" title="Screens" className="mt-12 border-t-0 pt-0">
      <div
        className="screen-panel mt-6 grid items-center gap-8 border border-border px-6 py-10 text-white sm:px-10 md:grid-cols-[1fr_auto]"
        style={{ "--tint": project.tint } as CSSProperties}
      >
        <div>
          {project.icon && (
            <Image
              src={project.icon}
              alt={`${project.title} logo`}
              width={72}
              height={72}
              className="size-[72px] rounded-[18px] shadow-lg ring-1 ring-white/15"
            />
          )}
          <p className="mt-5 text-2xl font-extrabold tracking-tight">{project.title}</p>
          <p className="mono-label mt-2 text-white/75">{screenCounts(project)}</p>
          <p className="mt-4 max-w-[40ch] text-sm leading-relaxed text-white/75">
            {project.screenshotNote ??
              (source === "design"
              ? "From the app\u2019s design file, not the built app. Screens from the build will replace these."
              : source === "store"
                ? "The screenshots from the app\u2019s published store listing. They page through on their own; hover to pause, or pick one below."
                : "Captured from the running app at phone size. The phone pages through every screen; hover it to pause, or pick one below it.")}
          </p>
        </div>
        {phones.length > 0 && (
          <div className="flex justify-center">
            <PhoneCycler screens={phones} title={project.title} />
          </div>
        )}
      </div>

      {groups.map((g) => (
        <div key={g.id} className="mt-10">
          <h3 id={`screens-${g.id}`} className="mono-label text-muted-foreground">
            {g.title} · {g.screens.length}
          </h3>
          {/* Focusable so keyboard users can scroll the strip with the arrow keys. */}
          <ul
            aria-labelledby={`screens-${g.id}`}
            tabIndex={0}
            className="screen-strip mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {g.screens.map((s) => (
              <li
                key={s.src}
                className={cn("shrink-0 snap-start", s.frame === "browser" ? "w-[min(82vw,560px)]" : "w-[min(46vw,200px)]")}
              >
                <figure>
                  {s.frame === "browser" ? (
                    <BrowserScreen screen={s} sizes="560px" decorative />
                  ) : (
                    <PhoneScreen screen={s} sizes="200px" decorative />
                  )}
                  <figcaption className="mt-3 text-xs leading-snug text-muted-foreground">{s.alt}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </DocSection>
  );
}
