import { ArrowUpRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { Reveal } from "@/components/motion/Reveal";
import { PipelineCards } from "./pipeline/PipelineCards";
import { FlowDiagram } from "./pipeline/FlowDiagram";
import { BuildSteps } from "./pipeline/BuildSteps";
import { StackWall } from "./pipeline/StackWall";

/**
 * 01 How I Ship — the deep-dive section. The reference opens with a long,
 * specific section about what its author actually does all day; this is the
 * same structure (lead, capability cards, pipeline figure, numbered steps,
 * stack wall) for this owner's specialism: React Native apps from a design
 * file to a signed store release.
 */
export function ShipPipeline() {
  return (
    <section id="pipeline" aria-labelledby="pipeline-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={1}
          title="How I Ship"
          titleId="pipeline-title"
          subtitle="From a design file to a signed release on Google Play and the App Store — and what happens after it is live."
        />

        <Reveal y={22} duration={0.6} amount={0.2}>
          <div className="mb-12 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-14">
            <p className="text-lg leading-relaxed text-foreground md:text-xl">
              Most of my work is the whole distance: taking a design, building it in React Native for Android
              and iOS, wiring the services the product depends on, and getting a signed build through review.
              The part people underestimate is everything after the first release.
            </p>
            <div className="rounded-lg border border-border bg-card p-6">
              <p className="mono-label uppercase text-accent">What I own</p>
              <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {[
                  "The app itself — screens, navigation, state and performance.",
                  "The services behind it — Firebase, notifications, maps, payments, ads.",
                  "The release — signed builds, store submission and what the crash data says next.",
                ].map((line) => (
                  <li key={line} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        <PipelineCards />

        <div className="mt-14">
          <h3 className="mono-label mb-5 uppercase text-muted-foreground">The pipeline, start to finish</h3>
          <FlowDiagram />
        </div>

        <div className="mt-14">
          <h3 className="mono-label mb-5 uppercase text-muted-foreground">Six steps, every build</h3>
          <BuildSteps />
        </div>

        <div className="mt-16">
          <StackWall />
        </div>

        <div className="mt-12 text-center">
          <PillButton
            href="/experience"
            variant="secondary"
            className="px-8"
            icon={<ArrowUpRight aria-hidden="true" className="size-4" />}
          >
            Experience &amp; skills in full
          </PillButton>
        </div>
      </div>
    </section>
  );
}
