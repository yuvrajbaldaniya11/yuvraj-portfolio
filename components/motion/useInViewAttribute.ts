"use client";

import { useEffect, type RefObject } from "react";

export type InViewOptions = {
  /** Fraction of the element that must be visible (0–1). */
  amount?: number;
  /** Stop observing after the first entry. false = toggles on every enter/leave. */
  once?: boolean;
  rootMargin?: string;
  /** Called on every change, after the attribute is updated. */
  onChange?: (inView: boolean) => void;
};

/**
 * Toggles a `data-inview` attribute on the element with an IntersectionObserver.
 * The attribute is set outside React (no re-render); CSS in globals.css drives
 * the actual animation, and its hidden states only apply under `html.js`.
 */
export function useInViewAttribute<T extends Element>(
  ref: RefObject<T | null>,
  { amount = 0.2, once = true, rootMargin, onChange }: InViewOptions = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.setAttribute("data-inview", "");
      onChange?.(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.setAttribute("data-inview", "");
          onChange?.(true);
          if (once) io.disconnect();
        } else if (!once) {
          el.removeAttribute("data-inview");
          onChange?.(false);
        }
      },
      { threshold: amount, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, amount, once, rootMargin, onChange]);
}
