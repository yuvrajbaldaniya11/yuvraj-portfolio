"use client";

import { useRef, type CSSProperties } from "react";
import type { ExperienceItem } from "@/content/types";
import { cn } from "@/lib/utils";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-07" → "Jul 2025" (fixed English months: same on server and client). */
export function formatMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return m ? `${MONTHS[m - 1]} ${y}` : String(y);
}

export const formatPeriod = (start: string, end: string | null) =>
  `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;

/**
 * One company on the timeline: outlined ghost name, accent company title with
 * period pill, rail (draws down, pulse dot loops while in view) and a ring node,
 * head and bullet list per role. Roles are newest first.
 */
export function CompanyBlock({ company, roles }: { company: string; roles: ExperienceItem[] }) {
  const ref = useRef<HTMLElement>(null);
  useInViewAttribute(ref, { amount: 0.05, once: false });

  const oldest = roles[roles.length - 1];
  const newest = roles[0];
  const period = formatPeriod(oldest.startISO, newest.endISO);
  let j = 0;

  return (
    <article ref={ref} className={cn("xp-root", "rule-t relative overflow-hidden py-10 md:py-12")}>
      <span
        aria-hidden="true"
        className="text-outline pointer-events-none absolute -top-1 left-0 select-none whitespace-nowrap text-[13vw] font-extrabold uppercase leading-none opacity-5 stretch-115 md:text-[7vw]"
      >
        {company} · {company} ·
      </span>

      <div className="relative mb-9 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mono-label mb-1.5 text-muted-foreground">COMPANY</p>
          <h3 className="text-3xl font-extrabold leading-none tracking-tight text-accent stretch-110 md:text-[2.6rem]">
            {company}
          </h3>
        </div>
        <p className="mono-label rounded-full border border-primary/50 bg-primary/10 px-4 py-2 uppercase text-accent">
          <span className="sr-only">Period: </span>
          {period}
        </p>
      </div>

      <div className="relative pl-6 md:pl-8">
        <span aria-hidden="true" className={cn("xp-rail", "absolute bottom-2 left-[5px] top-2 w-px bg-border")} />
        <span aria-hidden="true" className={cn("xp-track", "pointer-events-none absolute bottom-2 left-[2px] top-[4px] w-[7px]")}>
          <span className={cn("xp-pulse", "absolute left-0 top-0 size-[7px] rounded-full bg-primary")} />
        </span>

        {roles.map((role, i) => (
          <div key={`${role.role}-${role.startISO}`} className={cn("relative", i > 0 && "mt-10")}>
            <span
              aria-hidden="true"
              className={cn(
                "xp-node",
                "absolute -left-6 top-[7px] size-[11px] rounded-full border-2 border-primary bg-background md:-left-8",
              )}
              style={{ "--i": i } as CSSProperties}
            />
            <div className="xp-head" style={{ "--i": i } as CSSProperties}>
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h4 className="text-lg font-bold tracking-tight md:text-xl">{role.role}</h4>
                <span className="mono-label text-muted-foreground">
                  <time dateTime={role.startISO}>{formatMonth(role.startISO)}</time> –{" "}
                  {role.endISO ? <time dateTime={role.endISO}>{formatMonth(role.endISO)}</time> : "Present"}
                </span>
                <span className="mono-label text-muted-foreground">· {role.location}</span>
                {roles.length > 1 && (
                  <span aria-hidden="true" className="mono-label hidden text-muted-foreground/60 sm:inline">
                    · {String(roles.length - i).padStart(2, "0")}
                  </span>
                )}
              </div>
            </div>
            <ul className="mt-4 max-w-[82ch] space-y-2">
              {role.points.map((point) => (
                <li
                  key={point}
                  className={cn(
                    "xp-bullet",
                    "relative pl-5 text-sm leading-relaxed text-foreground/90 md:text-[15px]",
                    "before:absolute before:left-0 before:top-[0.62em] before:h-px before:w-2.5 before:bg-primary",
                  )}
                  style={{ "--j": j++ } as CSSProperties}
                >
                  {point}
                </li>
              ))}
              {role.tags.length > 0 && (
                <li className={cn("xp-bullet", "pt-1")} style={{ "--j": j++ } as CSSProperties}>
                  <ul className="flex flex-wrap gap-2" aria-label={`Technologies used at ${company}`}>
                    {role.tags.map((tag) => (
                      <li key={tag} className="tech-chip">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </article>
  );
}
