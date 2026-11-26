"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Phone rail tree: reveals a group's remaining skills. Sets `data-open` on the
 * enclosing `[data-tgroup]`; the CSS hides `[data-extra]` chips below md only
 * under html.js, so without JS (and from md up) every chip is shown and this
 * button is hidden.
 */
export function MoreToggle({ controls, count, group }: { controls: string; count: number; group: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={(e) => {
        const next = !open;
        e.currentTarget.closest("[data-tgroup]")?.toggleAttribute("data-open", next);
        setOpen(next);
      }}
      className="skl-more mono-label -ml-1 mt-2 min-h-8 items-center gap-1.5 rounded-md px-1 text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {open ? "Show fewer" : `+${count} more`}
      <span className="sr-only"> {group} skills</span>
      <ChevronDown
        aria-hidden="true"
        className={`size-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        strokeWidth={2}
      />
    </button>
  );
}
