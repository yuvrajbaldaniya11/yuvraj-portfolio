import Link from "next/link";
import { ArrowRight, Download, Mail } from "lucide-react";
import { site } from "@/content/site";
import { education, experience } from "@/content/experience";
import { getProject } from "@/content/projects";
import { skills } from "@/content/skills";
import { buildMetadata } from "@/lib/seo";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonRow, OutlineButton } from "@/components/doc/OutlineButton";
import { TimelineEntry } from "@/components/doc/TimelineEntry";
import { formatRange, joinList } from "@/components/doc/format";
import { proseLink } from "@/components/doc/link-styles";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { metaDescription } from "@/components/seo/description";

const companies = experience.map((e) => e.company);
// Web apps are on the resume for the current role only (Avatari Infotech).
const webCompany = experience.find((e) => e.current)?.company ?? companies[0];

export const metadata = buildMetadata({
  title: "About",
  // Dedicated (≤155 chars): the hero description alone is ~250.
  description: metaDescription(
    `${site.name}, React Native developer in ${site.city}: Android and iOS apps, Firebase and store releases at ${joinList(companies)}.`,
  ),
  path: "/about",
  type: "profile",
});

const SELECTED = ["unifiedclubs", "task-manager", "scaniz", "candlestick", "docscanner", "worldclock"]
  .map(getProject)
  .filter((p) => p !== undefined);

const group = (title: string) => skills.find((g) => g.title === title)?.items ?? [];
/** Mid-sentence casing for plain multi-word phrases ("Server-side architecture"); names and acronyms stay as-is. */
const inSentence = (items: string[]) =>
  items.map((s) => (/^[A-Z][a-z-]*( [a-z][a-z-]*)+$/.test(s) ? s[0].toLowerCase() + s.slice(1) : s));
const taskManager = getProject("task-manager");


export default function AboutPage() {
  return (
    <DocLayout
      breadcrumb={[{ label: "Home", href: "/" }, { label: "About" }]}
      eyebrow={site.hero.eyebrow}
      title={`About ${site.name}`}
      titleMaxCh={16}
      dek={site.hero.description}
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
      />

      <DocSection id="what-i-do" title="What I do">
        <div className="mt-4 space-y-4 leading-relaxed text-muted-foreground">
          <p>
            I build Android and iOS applications with React Native, professionally since {site.careerStart} at{" "}
            {joinList(companies)}, plus web applications at {webCompany}. That spans an in-house app portfolio and client work such as UnifiedClubs, which I
            took from UI/UX design integration through development to store deployment.
          </p>
          <p>
            On the backend I work with {joinList(inSentence(group("Backend")))}
            {taskManager && (
              <>
                {" "}
                — for example the{" "}
                <Link href={`/works/${taskManager.slug}`} className={proseLink}>
                  {taskManager.title}
                </Link>{" "}
                project, an Expo client backed by an Express API with MongoDB and JWT authentication
              </>
            )}
            .
          </p>
          <p>
            Across the app portfolio I integrate Firebase: {joinList(group("Firebase"))}. I also handle release
            preparation for the App Store and Google Play, and monetization with{" "}
            {joinList(["Google AdMob", "Meta Ads"])}.
          </p>
        </div>
        <ButtonRow>
          <OutlineButton href="/experience">Experience &amp; skills</OutlineButton>
          {site.resume && (
            <OutlineButton
              href={site.resume}
              download
              icon={<Download aria-hidden="true" className="size-4 shrink-0" />}
            >
              Resume (PDF)
            </OutlineButton>
          )}
        </ButtonRow>
      </DocSection>

      <DocSection id="experience" title="Experience">
        <div className="mt-6 space-y-7">
          {experience.map((job) => (
            <TimelineEntry
              key={`${job.company}-${job.startISO}`}
              title={job.role}
              meta={
                <>
                  {job.company} · {formatRange(job.startISO, job.endISO)}
                </>
              }
            >
              <p>{job.summary}</p>
            </TimelineEntry>
          ))}
        </div>
        <p className="mt-8 leading-relaxed text-muted-foreground">
          Responsibilities, tools and skills are on the{" "}
          <Link href="/experience" className={proseLink}>
            experience page
          </Link>
          .
        </p>
      </DocSection>

      <DocSection id="selected-projects" title="Selected projects">
        <ul className="mt-6 border-b border-border">
          {SELECTED.map((p) => (
            <li key={p.slug} className="rule-t">
              <Link
                href={`/works/${p.slug}`}
                className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4"
              >
                <span>
                  <span className="text-lg font-bold group-hover:text-accent">{p.title}</span>
                  <span className="text-muted-foreground"> — {p.tagline}</span>
                </span>
                <span className="mono-label text-muted-foreground">{p.context.toUpperCase()}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/works"
          className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-accent hover:underline underline-offset-4"
        >
          All work
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </DocSection>

      <DocSection id="education" title="Education">
        <div className="mt-6 space-y-7">
          {education.map((ed) => (
            <TimelineEntry
              key={ed.institution}
              title={ed.degree}
              meta={
                <>
                  {ed.institution} · {formatRange(ed.startISO, ed.endISO)}
                </>
              }
            >
              <p>{ed.summary}</p>
            </TimelineEntry>
          ))}
        </div>
      </DocSection>

      <DocSection id="get-in-touch" title="Get in touch">
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Email is the fastest way to reach me. I&apos;m based in {site.location} ({site.timezone}). More ways to
          connect are on the{" "}
          <Link href="/contact" className={proseLink}>
            contact page
          </Link>
          .
        </p>
        <ButtonRow>
          <OutlineButton href={`mailto:${site.email}`} icon={<Mail aria-hidden="true" className="size-4 shrink-0" />}>
            Email
          </OutlineButton>
          <OutlineButton href={site.social.github} icon={<BrandIcon name="github" />}>
            GitHub
          </OutlineButton>
          {site.social.linkedin && (
            <OutlineButton href={site.social.linkedin} icon={<BrandIcon name="linkedin" />}>
              LinkedIn
            </OutlineButton>
          )}
        </ButtonRow>
      </DocSection>
    </DocLayout>
  );
}
