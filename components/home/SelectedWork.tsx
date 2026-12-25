import { ArrowUpRight } from "lucide-react";
import { projects } from "@/content/projects";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { AppCarousel } from "@/components/home/AppCarousel";
import { AppPreviews } from "@/components/home/AppPreviews";

/** Apps with real screens, shown first as the reference's stacked preview cards. */
const showcase = projects.filter((p) => p.showcase && p.screenshots.length >= 3);

export function SelectedWork() {
  return (
    <section id="projects" aria-labelledby="projects-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={2}
          title="Selected Work"
          titleId="projects-title"
          subtitle={`Real screens from ${showcase.length} of my apps — onboarding and features, captured from each build. Then all ${projects.length} apps and projects.`}
        />
        <AppPreviews projects={showcase} />

        <h3 className="mono-label mb-6 mt-20 text-muted-foreground md:mt-28">
          Every app and project · {projects.length} in all · swipe or pick one below
        </h3>
        <AppCarousel
          projects={projects}
          /* Every case study in a plain list, for anyone who would rather not browse
             phone by phone. */
          actions={
            <PillButton href="/works" variant="secondary" className="px-5 sm:px-8" icon={<ArrowUpRight aria-hidden="true" className="size-4" />}>
              All case studies
            </PillButton>
          }
        />
      </div>
    </section>
  );
}
