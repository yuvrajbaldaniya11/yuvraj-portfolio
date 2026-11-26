"use client";

import type { MouseEvent, ReactNode } from "react";
import { scrollToSection } from "@/lib/scroll";

/**
 * In-page link to `#id` that smooth-scrolls 80px below the header (with the
 * re-target loop for content-visibility sections) and leaves the URL hash
 * alone, like the reference. Plain anchor jump without JS.
 */
export function ScrollLink({
  to,
  children,
  className,
  "aria-label": ariaLabel,
  title,
  tabIndex,
}: {
  to: string;
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
  title?: string;
  tabIndex?: number;
}) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!scrollToSection(to)) return;
    e.preventDefault();
  };
  return (
    <a href={`#${to}`} onClick={onClick} className={className} aria-label={ariaLabel} title={title} tabIndex={tabIndex}>
      {children}
    </a>
  );
}
