import type { CSSProperties } from "react";
import type { SkillGroup } from "@/content/types";
import { InView } from "../InView";
import { MindMap } from "./MindMap";
import { MoreToggle } from "./MoreToggle";

/** Chips shown per group on phones before "+N more" (a group of PREVIEW + 1 shows whole). */
const PREVIEW = 4;

const slug = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-");

function RailTree({ groups, title, subtitle }: { groups: SkillGroup[]; title: string; subtitle: string }) {
  return (
    <InView amount={0.08} once={false} className="skl-tree relative pl-6">
      <span aria-hidden="true" className="skl-rail absolute bottom-6 left-[5px] top-2 w-px origin-top bg-border" />
      <div
        aria-hidden="true"
        className="skl-badge mb-7 inline-flex flex-col items-center rounded-2xl border-2 border-primary bg-card px-6 py-3.5"
      >
        <span className="text-[15px] font-extrabold tracking-wide">{title}</span>
        <span className="mono-label mt-0.5 text-muted-foreground">{subtitle}</span>
      </div>
      <ul className="space-y-7 md:space-y-8">
        {groups.map((g, d) => {
          const id = `skl-${slug(g.title)}`;
          const extra = g.items.length > PREVIEW + 1 ? g.items.length - PREVIEW : 0;
          return (
            <li key={g.title} data-tgroup="" className="skl-tbranch relative" style={{ "--d": d } as CSSProperties}>
              <span
                aria-hidden="true"
                className="absolute -left-6 top-[13px] size-[11px] rounded-full border-2 border-primary bg-background"
              />
              <span className="relative inline-block">
                <h3
                  id={`${id}-t`}
                  className="mono-label inline-block rounded-lg border border-border bg-secondary px-3.5 py-2 font-semibold uppercase"
                >
                  {g.title}
                </h3>
                <span
                  aria-hidden="true"
                  className="skl-haccent pointer-events-none absolute -inset-px rounded-lg border border-primary"
                />
              </span>
              <p className="skl-tdesc mt-2.5 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
                {g.description}
              </p>
              <ul id={id} aria-labelledby={`${id}-t`} className="mt-3 flex flex-wrap gap-1.5">
                {g.items.map((item, j) => (
                  <li
                    key={item}
                    data-extra={extra && j >= PREVIEW ? "" : undefined}
                    className="skl-chip mono-label min-w-0 max-w-full rounded-md border border-border bg-card px-2.5 py-1 text-muted-foreground [overflow-wrap:anywhere]"
                    style={{ "--j": j, "--k": j - PREVIEW } as CSSProperties}
                  >
                    {item}
                  </li>
                ))}
              </ul>
              {extra > 0 && <MoreToggle controls={id} count={extra} group={g.title} />}
            </li>
          );
        })}
      </ul>
    </InView>
  );
}

/**
 * Skill groups as a horizontal mind map (lg+) with drawing edges and travelling
 * pulse dots, or a vertical rail tree below lg (the reference's 920px map gets
 * clipped at 768–1023). The map is decorative; an sr-only list mirrors it.
 * Both show each group's one-line description. On phones each group previews
 * its first few skills with a "+N more" toggle.
 */
export function SkillMap({ groups, title, subtitle }: { groups: SkillGroup[]; title: string; subtitle: string }) {
  return (
    <>
      <div className="lg:hidden">
        <RailTree groups={groups} title={title} subtitle={subtitle} />
      </div>
      <div className="hidden lg:block">
        <MindMap groups={groups} title={title} subtitle={subtitle} />
        <div className="sr-only">
          {groups.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <p>{g.description}</p>
              <ul>
                {g.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
