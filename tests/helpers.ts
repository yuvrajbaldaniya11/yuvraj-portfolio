import { expect, type Page } from "@playwright/test";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { featuredNotes, notes } from "@/content/notes";
import { skills } from "@/content/skills";

export { featuredNotes, notes, projects, site, skills };

/** Every route the site serves with a 200, in sitemap order. */
export const STATIC_ROUTES = [
  "/",
  "/about",
  "/experience",
  "/contact",
  "/works",
  "/notes",
  "/privacy",
] as const;
export const CASE_STUDY_ROUTES = projects.map((p) => `/works/${p.slug}`);
export const NOTE_ROUTES = notes.map((n) => `/notes/${n.slug}`);
export const ALL_ROUTES = [...STATIC_ROUTES, ...CASE_STUDY_ROUTES, ...NOTE_ROUTES];

/** A representative subset (one of each template) for the heavier checks. */
export const TEMPLATE_ROUTES = [
  "/",
  "/about",
  "/experience",
  "/contact",
  "/works",
  "/works/unifiedclubs",
  "/notes",
  "/notes/redux-toolkit-context-react-query",
  "/nope",
];

/** Two articles with distinctive layouts: one with a table, one long one. */
export const TABLE_NOTE = "redux-toolkit-context-react-query";
export const LONG_NOTE = "fcm-notifee-push-notifications";

/** Zero-padded counter text, as the carousel and cards show it ("08"). */
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Home sections linked from the header, in page order (mirrors components/layout/nav.ts). */
export const HOME_SECTIONS = ["pipeline", "projects", "apps", "experience", "notes", "contact"] as const;

/** Every numbered home section, top to bottom, with its SectionHeading number. */
export const HOME_SECTION_ORDER = [
  ["pipeline", 1],
  ["projects", 2],
  ["apps", 3],
  ["all-work", 4],
  ["skills", 5],
  ["experience", 6],
  ["notes", 7],
  ["background", 8],
  ["games", 9],
  ["contact", 10],
] as const;

/** Header offset used by lib/scroll.ts (sections land 80px below the top). */
export const NAV_OFFSET = 80;

/**
 * Accessible name of a card action, e.g. "Case study: UnifiedClubs". The title
 * is an sr-only span, so Chrome may put a space before the colon.
 */
export const cardAction = (action: "Case study" | "Details", title: string) =>
  new RegExp(`^${action}\\s*:\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

/**
 * The page's visible h1. Client navigations keep the previous route mounted
 * but hidden (React Activity), so a bare "h1" selector can match two.
 */
export const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

export const isMobileProject = (name: string) => name.startsWith("mobile");

/**
 * Persist a color mode / accent before the page's head script runs (same keys
 * as lib/theme.ts), so the first paint already uses them.
 */
export async function presetTheme(page: Page, { mode, accent }: { mode?: "dark" | "light"; accent?: string }) {
  await page.addInitScript(
    ([m, a]) => {
      try {
        if (m) localStorage.setItem("yb-dark-mode", String(m === "dark"));
        if (a) localStorage.setItem("yb-accent", a);
      } catch {}
    },
    [mode, accent] as const,
  );
}

/** Navigate and wait until React has mounted (ThemeSync sets window.__ybMounted). */
export async function gotoReady(page: Page, path: string, { guide = false }: { guide?: boolean } = {}) {
  // Byte's first-visit intro would open over the page mid-test; mark it seen unless a test is about the guide.
  if (!guide) {
    await page.addInitScript(() => {
      try {
        if (!localStorage.getItem("yb-guide")) localStorage.setItem("yb-guide", JSON.stringify({ introSeen: true }));
      } catch {}
    });
  }
  const res = await page.goto(path, { waitUntil: "load" });
  await page.waitForFunction(() => (window as unknown as { __ybMounted?: boolean }).__ybMounted === true);
  return res;
}

/** Scroll position settles (no change across a few animation frames). */
export async function waitForScrollSettled(page: Page) {
  await page.waitForFunction(
    () =>
      new Promise<boolean>((resolve) => {
        let last = window.scrollY;
        let still = 0;
        let frames = 0;
        const tick = () => {
          frames++;
          if (window.scrollY === last) still++;
          else {
            still = 0;
            last = window.scrollY;
          }
          if (still >= 6) resolve(true);
          else if (frames > 600) resolve(false);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

/** Assert the section with `id` sits just below the header (or the page is at max scroll). */
export async function expectSectionAtTop(page: Page, id: string) {
  await expect
    .poll(
      () =>
        page.evaluate(
          ([sid, offset]) => {
            const el = document.getElementById(sid as string);
            if (!el) return "missing";
            const top = el.getBoundingClientRect().top;
            const atBottom = window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2;
            // JS scrolling (lib/scroll) uses an 80px offset; native hash jumps use
            // the html scroll-padding-top (5rem). Either is clear of the header.
            const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
            const lo = Math.min(offset as number, pad || (offset as number)) - 8;
            const hi = Math.max(offset as number, pad) + 8;
            if (top >= lo && top <= hi) return "ok";
            if (atBottom && top >= 0 && top < window.innerHeight) return "ok";
            return `top=${Math.round(top)}`;
          },
          [id, NAV_OFFSET] as const,
        ),
      { message: `#${id} should land under the header`, timeout: 10_000 },
    )
    .toBe("ok");
}
