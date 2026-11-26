"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type TocItem = { id: string; text: string };

/**
 * Sticky "On this page" list for wide screens. Highlights the section whose
 * heading was passed most recently (scrollspy). Works as plain anchor links
 * without JavaScript.
 */
export function ArticleToc({ items, className }: { items: TocItem[]; className?: string }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = items
      .map((it) => document.getElementById(it.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!headings.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // The current section is the last heading above 30% of the viewport.
      const line = window.innerHeight * 0.3;
      let current: string | null = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= line) current = h.id;
        else break;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav aria-labelledby="toc-title" className={cn("art-toc", className)}>
      <p id="toc-title" className="mono-label uppercase text-muted-foreground">
        On this page
      </p>
      <ol className="mt-4">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              aria-current={active === it.id ? "location" : undefined}
              className="art-toc-link"
            >
              {it.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
