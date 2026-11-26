"use client";

import { useEffect } from "react";
import { scrollToSection } from "@/lib/scroll";

/** Id of a home section in `hash` ("#contact"), or "" when it isn't one. */
function sectionId(hash: string) {
  let id = "";
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return "";
  }
  return id && document.getElementById(id)?.closest("main") ? id : "";
}

/**
 * Lands `/#section` loads (and client navigations such as the footer's
 * `/#contact`) on the section. The browser's own fragment jump is computed
 * against the `contain-intrinsic-size` placeholders of the cv-auto sections,
 * which change size once they render, so it can stop short of the target (or
 * under the header); scrollToSection re-targets until the section sits 80px
 * below the header. Renders nothing.
 *
 * Same-page `/#section` links (the footer's, already on home) are taken over
 * too: Next.js would only do the same fragment jump. Header links handle their
 * own clicks and are left alone.
 */
export function HashLanding() {
  useEffect(() => {
    const id = sectionId(window.location.hash);
    if (id) scrollToSection(id, { focus: false });

    // Capture phase: runs before the Link's React handler, which skips clicks
    // that are already defaultPrevented.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href^='/#']");
      if (!a || (a.target && a.target !== "_self") || a.closest("[data-site-header]")) return;
      const url = new URL(a.href);
      if (url.pathname !== window.location.pathname) return;
      const target = sectionId(url.hash);
      if (!target) return;
      e.preventDefault();
      // Native history calls stay in sync with the App Router.
      if (window.location.hash !== url.hash) window.history.pushState(null, "", url.hash);
      scrollToSection(target);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
