import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { incomingProjects, liveProjects, projects } from "@/content/projects";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { Stagger } from "@/components/motion/Stagger";
import { AppMark } from "@/components/work/AppMark";
import { statusGroup, statusLabel, type StatusGroup } from "@/components/work/project-status";

/**
 * 04 Everything I've Worked On — the complete index, as compact app tiles
 * grouped by release state (an unreleased app is never read as shipped): live,
 * then incoming, then client and personal work. Inside each group the curated
 * content order holds, so Task Manager stays last. Four tiles a row on wide
 * screens (two on phones) keeps the whole index short.
 */
const GROUPS: { id: StatusGroup; title: string; note: string }[] = [
  { id: "live", title: "Live", note: "On Google Play or the web" },
  { id: "incoming", title: "Incoming", note: "Built, release coming" },
  { id: "other", title: "Client & personal", note: "Private builds and side projects" },
];

export function AllWork() {
  return (
    <section id="all-work" aria-labelledby="all-work-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={4}
          title="Everything I've Worked On"
          titleId="all-work-title"
          subtitle={`All ${projects.length} apps and projects at a glance — ${liveProjects.length} live on the stores, ${incomingProjects.length} incoming, plus client and personal work.`}
        />

        <div className="space-y-10 md:space-y-12">
          {GROUPS.map((g) => {
            const items = projects.filter((p) => statusGroup(p) === g.id);
            if (items.length === 0) return null;
            const headingId = `all-work-${g.id}`;
            return (
              <section key={g.id} aria-labelledby={headingId}>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-3">
                  <h3 id={headingId} className="flex items-baseline gap-3 text-lg font-bold tracking-tight md:text-xl">
                    {g.title}
                    <span className="font-mono text-sm font-medium text-accent">
                      {String(items.length).padStart(2, "0")}
                    </span>
                  </h3>
                  <p className="mono-label text-muted-foreground">{g.note}</p>
                </div>

                <Stagger
                  as="ul"
                  itemAs="li"
                  step={0.02}
                  y={10}
                  duration={0.35}
                  amount={0.05}
                  className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-4"
                >
                  {items.map((p) => {
                    const status = statusLabel(p);
                    return (
                      <Link
                        key={p.slug}
                        href={`/works/${p.slug}`}
                        className="group flex h-full items-center gap-2.5 border border-border bg-card p-2.5 transition-colors hover:border-primary/60 hover:bg-primary/[0.04] sm:gap-3 sm:p-3"
                      >
                        <AppMark project={p} size={40} className="max-sm:!size-8 max-sm:!rounded-lg" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 text-sm font-bold leading-tight tracking-tight transition-colors group-hover:text-accent md:text-base md:leading-tight">
                            {p.title}
                          </span>
                          <span className="mono-label mt-0.5 block truncate uppercase !text-[0.62rem] text-muted-foreground">
                            {p.category}
                            {status && g.id !== "incoming" ? ` · ${status}` : ""}
                          </span>
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="hidden size-4 shrink-0 text-muted-foreground transition-all sm:block duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        />
                      </Link>
                    );
                  })}
                </Stagger>
              </section>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <PillButton
            href="/works"
            variant="secondary"
            className="px-8"
            icon={<ArrowUpRight aria-hidden="true" className="size-4" />}
          >
            Browse the case studies
          </PillButton>
        </div>
      </div>
    </section>
  );
}
