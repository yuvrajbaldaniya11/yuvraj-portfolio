import type { ReactNode } from "react";

/**
 * Compact timeline entry from the reference About page: 2px accent/50 left
 * rule, bold h3, accent mono meta, muted body. No dots or nodes.
 */
export function TimelineEntry({ title, meta, children }: { title: ReactNode; meta: ReactNode; children?: ReactNode }) {
  return (
    <article className="border-l-2 border-primary/50 pl-5">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mono-label mt-1 text-accent">{meta}</p>
      {children && <div className="mt-2 leading-relaxed text-muted-foreground">{children}</div>}
    </article>
  );
}
