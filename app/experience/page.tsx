import Link from "next/link";
import { Download } from "lucide-react";
import { site } from "@/content/site";
import { education, experience } from "@/content/experience";
import { skills } from "@/content/skills";
import { buildMetadata } from "@/lib/seo";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { TechChip } from "@/components/ui/TechChip";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { ButtonRow, OutlineButton } from "@/components/doc/OutlineButton";
import { formatMonth, joinList } from "@/components/doc/format";
import { proseLink } from "@/components/doc/link-styles";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { metaDescription } from "@/components/seo/description";

const companies = joinList(experience.map((e) => e.company));
// Web apps are on the resume for the current role only.
const webCompany = experience.find((e) => e.current)?.company ?? experience[0].company;
const lede = `React Native development since ${site.careerStart} at ${companies} in ${site.city}: Android and iOS apps (plus web apps at ${webCompany}), Firebase integrations and store releases. Below are the roles, education and the tools I work with.`;

export const metadata = buildMetadata({
  title: "Experience & Skills",
  // Dedicated (≤155 chars): the lede is ~210.
  description: metaDescription(
    `${site.name}'s React Native roles at ${companies} since ${site.careerStart}, plus education and skills from Firebase to Node.js and MongoDB.`,
  ),
  path: "/experience",
});

const card = "mt-7 border border-border bg-card p-6 md:p-8";

function Dates({ startISO, endISO }: { startISO: string; endISO: string | null }) {
  return (
    <>
      <time dateTime={startISO}>{formatMonth(startISO).toUpperCase()}</time>
      {" — "}
      {endISO ? <time dateTime={endISO}>{formatMonth(endISO).toUpperCase()}</time> : "PRESENT"}
    </>
  );
}

export default function ExperiencePage() {
  return (
    <DocLayout
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Experience" }]}
      eyebrow="EXPERIENCE & SKILLS"
      title="Experience"
      dek={lede}
      dekClassName="mt-6 max-w-[64ch] text-lg"
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Experience", path: "/experience" },
        ]}
      />

      <DocSection id="work" title="Work experience">
        {experience.map((job) => (
          <article key={`${job.company}-${job.startISO}`} className={card}>
            <p className="mono-label text-accent">
              <Dates startISO={job.startISO} endISO={job.endISO} /> · {job.location.toUpperCase()}
            </p>
            <h3 className="mt-3 text-xl font-bold md:text-2xl">
              {job.role}
              <span className="text-muted-foreground"> · {job.company}</span>
            </h3>
            <p className="mt-4 leading-relaxed text-muted-foreground">{job.summary}</p>
            <ul className="mt-5 list-disc space-y-2.5 pl-6 leading-relaxed text-muted-foreground marker:text-primary">
              {job.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <ul aria-label="Technologies" className="mt-6 flex flex-wrap gap-2">
              {job.tags.map((tag) => (
                <TechChip key={tag} as="li">
                  {tag}
                </TechChip>
              ))}
            </ul>
          </article>
        ))}
      </DocSection>

      <DocSection id="education" title="Education">
        {education.map((ed) => (
          <article key={ed.institution} className={card}>
            <p className="mono-label text-accent">
              <Dates startISO={ed.startISO} endISO={ed.endISO} /> · {ed.institution.toUpperCase()}
            </p>
            <h3 className="mt-3 text-xl font-bold md:text-2xl">{ed.degree}</h3>
            <p className="mt-4 leading-relaxed text-muted-foreground">{ed.summary}</p>
          </article>
        ))}
      </DocSection>

      <DocSection id="skills" title="Skills">
        {/* An odd last group spans both columns instead of sitting alone. */}
        <div className="mt-8 grid gap-x-10 gap-y-9 sm:grid-cols-2 sm:[&>:last-child:nth-child(odd)]:col-span-2">
          {skills.map((group) => {
            const id = `skills-${group.title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
            return (
              <div key={group.title}>
                <h3 id={id} className="text-lg font-bold">
                  {group.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{group.description}</p>
                <ul aria-labelledby={id} className="mt-3.5 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <TechChip key={item} as="li">
                      {item}
                    </TechChip>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </DocSection>

      <DocSection id="resume" title="Resume">
        <p className="mt-4 leading-relaxed text-muted-foreground">
          My work history as a PDF. To get in touch, see the{" "}
          <Link href="/contact" className={proseLink}>
            contact page
          </Link>
          .
        </p>
        <ButtonRow>
          {site.resume && (
            <OutlineButton
              href={site.resume}
              download
              icon={<Download aria-hidden="true" className="size-4 shrink-0" />}
            >
              Download resume (PDF)
            </OutlineButton>
          )}
          <OutlineButton href={site.social.github} icon={<BrandIcon name="github" />}>
            GitHub
          </OutlineButton>
          <OutlineButton href="/about">About</OutlineButton>
        </ButtonRow>
      </DocSection>
    </DocLayout>
  );
}
