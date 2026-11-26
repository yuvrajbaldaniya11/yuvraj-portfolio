import { ArrowRight } from "lucide-react";
import { toolCount } from "@/content/pipeline";
import { projects } from "@/content/projects";
import { ScrollLink } from "./ScrollLink";

/**
 * Hero side card (reference: its `<AI agents />` teaser panel). Points at the
 * two sections that answer "what does this person actually do": the ship
 * pipeline and the work itself. Counts come from content, not from prose.
 */
export function HeroPanel({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="rounded-lg border border-border bg-card p-6">
        <p className="mono-label text-accent">
          <span aria-hidden="true">{"<"}</span>
          React Native
          <span aria-hidden="true">{" />"}</span>
        </p>
        <p className="mt-3 text-base leading-relaxed text-foreground">
          Apps built for Android and iOS from one codebase, wired to the services they need and signed for
          the stores.
        </p>

        <dl className="mono-label mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-5">
          <div>
            <dt className="uppercase !text-[0.62rem] text-muted-foreground">Apps &amp; projects</dt>
            <dd className="mt-0.5 text-lg font-semibold text-accent">{projects.length}</dd>
          </div>
          <div>
            <dt className="uppercase !text-[0.62rem] text-muted-foreground">Tools in use</dt>
            <dd className="mt-0.5 text-lg font-semibold text-accent">{toolCount}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
          <ScrollLink
            to="pipeline"
            className="mono-label inline-flex min-h-11 items-center gap-1.5 font-semibold text-accent underline-offset-4 hover:underline"
          >
            How I ship
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </ScrollLink>
          <ScrollLink
            to="projects"
            className="mono-label inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
          >
            See my work
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </ScrollLink>
        </div>
      </div>
    </div>
  );
}
