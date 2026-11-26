import { ArrowUpRight, Download } from "lucide-react";
import { experience } from "@/content/experience";
import { site } from "@/content/site";
import type { ExperienceItem } from "@/content/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { CompanyBlock } from "./experience/CompanyBlock";

/** Roles grouped by company, in content order (newest first). */
function byCompany(items: ExperienceItem[]) {
  const groups: { company: string; roles: ExperienceItem[] }[] = [];
  for (const item of items) {
    const group = groups.find((g) => g.company === item.company);
    if (group) group.roles.push(item);
    else groups.push({ company: item.company, roles: [item] });
  }
  return groups;
}

export function ExperienceSection() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={6}
          title="Experience"
          titleId="experience-title"
          subtitle="Where I've been building and shipping mobile apps"
        />
        {byCompany(experience).map((g) => (
          <CompanyBlock key={g.company} company={g.company} roles={g.roles} />
        ))}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <PillButton href="/experience" variant="secondary" className="px-8" icon={<ArrowUpRight aria-hidden="true" className="size-4" />}>
            Full experience
          </PillButton>
          {site.resume && (
            <PillButton
              href={site.resume}
              variant="ghost"
              external
              className="px-5 py-3.5"
              icon={<Download aria-hidden="true" className="size-4" />}
            >
              Résumé (PDF)
            </PillButton>
          )}
        </div>
      </div>
    </section>
  );
}
