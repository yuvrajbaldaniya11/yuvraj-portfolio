"use client";

import { type ReactNode, useCallback, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { WorkCard } from "./WorkCard";
import { ProjectDetailsModal } from "./ProjectDetailsModal";

/**
 * Project grid with the shared Details modal, which pages through every
 * project in the grid. Default: uniform, 1 column, 2 from 900px (the reference
 * splits at sm, but two ~336px cards at tablet width are too narrow for the
 * card's action row and long titles). `spans` (cycled per card) and
 * `leadEvery` give the home 7/5, 6/6 rhythm on the same 900px 2-column base.
 */
export function WorkGrid({
  projects,
  className,
  spans,
  leadEvery,
  initialCount,
  actions,
}: {
  projects: Project[];
  className?: string;
  spans?: readonly string[];
  leadEvery?: number;
  /**
   * Show only this many cards until "View more" is pressed. Every card is still
   * rendered (and still reachable from the Details modal); the extras are
   * `hidden`, which also takes them out of the accessibility tree, so the
   * toggle reports the real state. Omit to show all.
   */
  initialCount?: number;
  /**
   * Rendered beside the "View more" toggle in the same row (the home grid
   * passes its "All case studies" link). Comes in already rendered from the
   * server component, so that link still works with JS off.
   */
  actions?: ReactNode;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const close = useCallback(() => setOpen(null), []);

  const limit = initialCount ?? projects.length;
  const extra = Math.max(0, projects.length - limit);
  const collapsed = extra > 0 && !expanded;

  return (
    <>
      <div className={cn("grid gap-4 min-[900px]:grid-cols-2", className)}>
        {projects.map((p, i) => (
          <WorkCard
            key={p.slug}
            project={p}
            index={i}
            total={projects.length}
            onDetails={() => setOpen(i)}
            lead={leadEvery ? i % leadEvery === 0 : false}
            className={cn(spans?.[i % spans.length], collapsed && i >= limit && "hidden")}
          />
        ))}
      </div>

      {/* One row: the toggle and whatever the caller passes sit side by side,
          wrapping to two lines only when they no longer fit. */}
      {(extra > 0 || actions) && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {extra > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="btn-push inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-3.5 text-sm font-semibold text-foreground transition-colors hover:border-foreground sm:px-8"
            >
              {expanded ? "Show less" : `View more (${extra})`}
              <ChevronDown
                aria-hidden="true"
                className={cn("size-4 transition-transform duration-200", expanded && "rotate-180")}
              />
            </button>
          )}
          {actions}
        </div>
      )}

      <ProjectDetailsModal projects={projects} index={open} onClose={close} />
    </>
  );
}
