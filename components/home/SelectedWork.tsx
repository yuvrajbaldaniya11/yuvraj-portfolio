import { ArrowUpRight } from "lucide-react";
import { projects } from "@/content/projects";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { WorkGrid } from "@/components/work/WorkGrid";

// Reference rhythm, repeated every four cards: 7/5 then 6/6 on lg. One column
// below 900px (WorkGrid: two ~336px cards are too narrow for the action row);
// from 900px the first two of each group span both columns.
const SPANS = [
  "min-[900px]:col-span-2 lg:col-span-7",
  "min-[900px]:col-span-2 lg:col-span-5",
  "lg:col-span-6",
  "lg:col-span-6",
];

/** Cards shown before "View more". The rest stay rendered but hidden. */
const INITIAL = 8;

export function SelectedWork() {
  return (
    <section id="projects" aria-labelledby="projects-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={2}
          title="Selected Work"
          titleId="projects-title"
          subtitle={`${INITIAL} of the ${projects.length} apps and projects I've worked on — open the rest below.`}
        />
        <WorkGrid
          projects={projects}
          spans={SPANS}
          leadEvery={4}
          initialCount={INITIAL}
          className="lg:grid-cols-12"
          /* Sits next to "View more". Also a real link: that toggle needs JS,
             this works without it. */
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
