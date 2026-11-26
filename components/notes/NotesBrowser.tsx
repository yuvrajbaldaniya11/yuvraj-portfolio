"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type NotesGroup = {
  /** URL value for ?category= */
  slug: string;
  name: string;
  count: number;
  /** Server-rendered group (heading + cards). */
  content: ReactNode;
};

const EVENT = "notes:category";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
const readCategory = () => new URLSearchParams(window.location.search).get("category") ?? "";
// The prerendered HTML (and the no-JS page) always shows every group.
const serverCategory = () => "";

/**
 * Category filter for /notes. The full grouped list is rendered on the
 * server, so the page stays static and works without JavaScript; this
 * component only hides the groups that don't match. The selection lives in
 * the URL (?category=<slug>) through history.replaceState, so a filtered view
 * can be shared and survives reloads.
 */
export function NotesBrowser({ groups, total }: { groups: NotesGroup[]; total: number }) {
  const param = useSyncExternalStore(subscribe, readCategory, serverCategory);
  const active = groups.find((g) => g.slug === param) ?? null;
  const rootRef = useRef<HTMLDivElement>(null);

  const select = (slug: string | null) => {
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("category", slug);
    else url.searchParams.delete("category");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    window.dispatchEvent(new Event(EVENT));
  };

  // Touch screens have no hover: trace a card's border while it is in view.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) e.target.setAttribute("data-trace", "");
          else e.target.removeAttribute("data-trace");
        }
      },
      { threshold: 0.35 },
    );
    root.querySelectorAll("[data-note-card]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const shown = active ? active.count : total;

  return (
    <div ref={rootRef}>
      <div className="nts-filter">
        <div role="group" aria-label="Filter notes by category" className="nts-filter-row">
          <FilterButton pressed={!active} onClick={() => select(null)} label="All" count={total} />
          {groups.map((g) => (
            <FilterButton
              key={g.slug}
              pressed={active?.slug === g.slug}
              onClick={() => select(g.slug)}
              label={g.name}
              count={g.count}
            />
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {active ? `Showing ${shown} notes in ${active.name}` : `Showing all ${total} notes`}
      </p>

      <div className="nts-groups">
        {groups.map((g) => (
          <div key={g.slug} hidden={active !== null && active.slug !== g.slug}>
            {g.content}
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterButton({
  pressed,
  onClick,
  label,
  count,
}: {
  pressed: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn("nts-chip btn-push", pressed && "nts-chip-on")}
    >
      {label}
      <span className="nts-chip-count" aria-hidden="true">
        {count}
      </span>
      <span className="sr-only">
        {" "}
        ({count} {count === 1 ? "note" : "notes"})
      </span>
    </button>
  );
}
