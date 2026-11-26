import { expect, test, type Page } from "@playwright/test";
import { categorySlug } from "@/components/notes/categories";
import { CASE_STUDY_ROUTES, NOTE_ROUTES, STATIC_ROUTES, notes } from "./helpers";

const WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440, 1920];

// Settled layout (no reveal offsets mid-flight).
test.use({ reducedMotion: "reduce" });

/**
 * Horizontal overflow report for the current layout:
 * - `scroll`: the document is wider than the viewport (sideways scrolling).
 * - `cut`: visible elements that extend past the viewport edge without an
 *   in-viewport ancestor that clips them (body's overflow-x: clip hides the
 *   overflow, so content would be cut off instead of scrollable).
 */
async function overflowReport(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const scroll = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
    const clips = (el: Element) => {
      const ox = getComputedStyle(el).overflowX;
      return ox !== "visible";
    };
    const cut: string[] = [];
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement | SVGElement>("*"))) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.left >= -1 && r.right <= vw + 1) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
      if (el.closest("[aria-hidden=true]") && el.closest("[data-marquee-track]")) continue;
      // Clipped by an ancestor (other than body/html) that itself fits the viewport?
      let clipped = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        if (clips(a)) {
          const ar = a.getBoundingClientRect();
          if (ar.left >= -1 && ar.right <= vw + 1) {
            clipped = true;
            break;
          }
        }
      }
      if (clipped) continue;
      // Report only the outermost offender.
      const parent = el.parentElement;
      if (parent && parent !== document.body) {
        const pr = parent.getBoundingClientRect();
        if (pr.left < -1 || pr.right > vw + 1) continue;
      }
      const name =
        el.tagName.toLowerCase() +
        (el.id ? `#${el.id}` : "") +
        (typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : "");
      cut.push(`${name} [${Math.round(r.left)}, ${Math.round(r.right)}]`);
    }
    return { scroll, cut };
  });
}

/**
 * Pages and case studies at every width. Articles share one template, so each
 * is checked at the narrowest and the desktop width plus one more width in
 * rotation; across the 24 articles every width is covered several times.
 */
const EXTRA_ARTICLE_WIDTHS = WIDTHS.filter((w) => w !== 320 && w !== 1440);
const PLAN: [string, number[]][] = [
  ...[...STATIC_ROUTES, ...CASE_STUDY_ROUTES].map((p): [string, number[]] => [p, WIDTHS]),
  ...NOTE_ROUTES.map((p, i): [string, number[]] => [p, [320, EXTRA_ARTICLE_WIDTHS[i % EXTRA_ARTICLE_WIDTHS.length], 1440]]),
  // A filtered listing (fewer cards, chips row still full).
  [`/notes?category=${categorySlug(notes[notes.length - 1].category)}`, [320, 390, 768]],
];

for (const [path, widths] of PLAN) {
  test(`no horizontal overflow on ${path}`, async ({ page }) => {
    // The home page is ~3,500 nodes and this walks eight widths, each a full
    // load + scroll-through + a scan of every element. Comfortable alone
    // (~2s/width) but not under four parallel workers, where it hit the 60s cap.
    if (path === "/") test.slow();
    const failures: string[] = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "load" });
      // Render every content-visibility section once.
      await page.evaluate(async () => {
        const step = window.innerHeight;
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        }
        window.scrollTo(0, 0);
      });
      const { scroll, cut } = await overflowReport(page);
      if (scroll > 0) failures.push(`${width}px: document is ${scroll}px wider than the viewport`);
      if (cut.length) failures.push(`${width}px: content cut at the viewport edge: ${cut.slice(0, 5).join("; ")}`);
    }
    expect(failures).toEqual([]);
  });
}
