import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { incomingProjects, liveProjects, projects } from "@/content/projects";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { Stagger } from "@/components/motion/Stagger";

/**
 * 04 Everything I've Worked On — the reference's complete index.
 *
 * Every project, with its release state, so an unreleased app is
 * never read as shipped. The reference orders its list "newest first"; most
 * entries here have no confirmed year yet (docs/CONTENT_TODO.md tracks them),
 * so the list keeps the curated content order: live apps first, then client and
 * personal work, then everything still incoming.
 */
export function AllWork() {
  return (
    <section id="all-work" aria-labelledby="all-work-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={4}
          title="Everything I've Worked On"
          titleId="all-work-title"
          subtitle={`All ${projects.length} apps and projects in one list — ${liveProjects.length} live on the stores, ${incomingProjects.length} incoming, plus client and personal work.`}
        />

        <Stagger
          as="ul"
          itemAs="li"
          step={0.025}
          y={12}
          duration={0.4}
          amount={0.05}
          className="rule-t"
        >
          {projects.map((p, i) => (
            <Link
              key={p.slug}
              href={`/works/${p.slug}`}
              className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-border py-4 transition-colors hover:bg-primary/[0.04] md:grid-cols-[3rem_minmax(0,1fr)_10rem_7rem_auto] md:py-5"
            >
              {/* Not `.ghost-num`: its 0.9 opacity drops light-mode accent below
                  4.5:1 at this size (it only clears 3:1 large-text at text-2xl,
                  as in BuildSteps). `text-accent` is the AA-tuned token. */}
              <span aria-hidden="true" className="font-mono text-sm font-medium text-accent">
                {String(i + 1).padStart(2, "0")}
              </span>

              <span className="min-w-0">
                <span className="block truncate text-base font-bold tracking-tight transition-colors group-hover:text-accent md:text-lg">
                  {p.title}
                </span>
                {/* Category and context collapse under the title on phones. */}
                <span className="mono-label mt-0.5 block truncate uppercase !text-[0.62rem] text-muted-foreground md:hidden">
                  {p.category} · {p.storeStatus === "incoming" ? "Incoming" : (p.year ?? p.context)}
                </span>
              </span>

              <span className="mono-label hidden truncate uppercase text-muted-foreground md:block">
                {p.category}
              </span>

              {/* Release state, so an unreleased build is never read as shipped. */}
              <span className="mono-label hidden truncate text-muted-foreground md:block">
                {p.storeStatus === "live" || p.liveUrl ? (
                  // `liveUrl` covers the web projects: live, just not on a store.
                  <span className="text-accent">{p.year ? `LIVE · ${p.year}` : "LIVE"}</span>
                ) : p.storeStatus === "incoming" ? (
                  "INCOMING"
                ) : (
                  (p.year ?? <span aria-hidden="true">—</span>)
                )}
              </span>

              <ArrowUpRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
              />
            </Link>
          ))}
        </Stagger>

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
