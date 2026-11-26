// Smooth in-page scrolling with the header offset, ported from the reference:
// scrollTo(top - 80) then an rAF watchdog that re-targets if lazy content moved
// the section (up to 240 frames).

export const NAV_OFFSET = 80;

const maxScroll = () =>
  Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

function targetTop(el: Element) {
  const top = el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET;
  return Math.max(0, Math.min(top, maxScroll()));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Move keyboard focus to an in-page target without scrolling (WCAG 2.4.3), so
 * the next Tab continues from the section instead of jumping back to the
 * control that started the scroll. Non-focusable targets get tabindex=-1 and
 * `data-focus-target` (no focus ring, see globals.css).
 */
export function focusTarget(el: HTMLElement) {
  if (!el.hasAttribute("tabindex") && el.tabIndex < 0) {
    el.setAttribute("tabindex", "-1");
    el.setAttribute("data-focus-target", "");
  }
  el.focus({ preventScroll: true });
}

/**
 * Scroll to the element with `id`, 80px below the fixed header, and move focus
 * there (pass `focus: false` to keep it). Returns false if missing.
 */
export function scrollToSection(id: string, { focus = true }: { focus?: boolean } = {}): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
  window.scrollTo({ top: targetTop(el), behavior });
  if (focus) focusTarget(el);

  let last = -1;
  let still = 0;
  let frames = 0;
  const tick = () => {
    frames++;
    if (window.scrollY === last) still++;
    else {
      still = 0;
      last = window.scrollY;
    }
    if (still >= 3) {
      const t = targetTop(el);
      if (Math.abs(t - window.scrollY) <= 4) return;
      window.scrollTo({ top: t, behavior });
      still = 0;
    }
    if (frames < 240) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return true;
}

/** Smooth scroll to the top of the page (respects reduced motion). */
export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

/**
 * Scrollspy: id of the section spanning y = NAV_OFFSET + 1, or the last
 * existing section when scrolled to the bottom.
 */
export function activeSection(ids: readonly string[]): string | null {
  if (window.scrollY >= maxScroll() - 2) {
    for (let i = ids.length - 1; i >= 0; i--) if (document.getElementById(ids[i])) return ids[i];
    return null;
  }
  let current: string | null = null;
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    const { top, bottom } = el.getBoundingClientRect();
    if (top <= NAV_OFFSET + 1 && bottom > NAV_OFFSET + 1) current = id;
  }
  return current;
}
