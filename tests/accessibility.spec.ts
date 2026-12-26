import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ALL_ROUTES, gotoReady, presetTheme } from "./helpers";

/** Scroll the whole page once so lazily rendered (content-visibility) sections paint. */
async function renderAll(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    }
    window.scrollTo(0, 0);
  });
}

test.describe("axe: no serious or critical violations", () => {
  // Reduced motion: every reveal is at its final state, so contrast is measured
  // on the real colors, not mid-fade.
  test.use({ reducedMotion: "reduce" });

  for (const mode of ["dark", "light"] as const) {
    for (const path of ALL_ROUTES) {
      test(`${path} (${mode})`, async ({ page }) => {
        await presetTheme(page, { mode });
        await gotoReady(page, path);
        await expect(page.locator("html")).toHaveAttribute("data-color-mode", mode);
        await renderAll(page);
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
          .analyze();
        const blocking = results.violations
          .filter((v) => v.impact === "serious" || v.impact === "critical")
          .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`);
        expect(blocking).toEqual([]);
      });
    }
  }
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const path of ["/", "/about", "/works", "/works/candlestick", "/notes", "/notes/fcm-notifee-push-notifications"]) {
    test(`${path}: content visible and no endless animations`, async ({ page }) => {
      await gotoReady(page, path);
      await renderAll(page);
      // Every reveal-wrapped block is shown at full opacity without scrolling into view.
      const hidden = await page.evaluate(() =>
        Array.from(document.querySelectorAll<HTMLElement>("[data-reveal], [data-reveal-item]"))
          .filter((el) => Number(getComputedStyle(el).opacity) < 1)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(hidden).toEqual([]);
      await expect(page.locator("h1")).toBeAttached();
      await expect(page.locator("main")).toBeVisible();

      const endless = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === "running" && a.effect?.getComputedTiming().iterations === Infinity)
          .map((a) => (a instanceof CSSAnimation ? a.animationName : a.constructor.name)),
      );
      expect(endless).toEqual([]);
    });
  }

  test("tagline does not scramble", async ({ page }) => {
    await gotoReady(page, "/");
    // The visible tagline line: "> " prefix, scrambled phrase, blinking caret.
    const line = page.locator("#hero p", { has: page.locator(".animate-caret") });
    const tagline = line.locator(":scope > span[aria-hidden=true]").nth(1);
    const first = await tagline.textContent();
    expect(first?.trim().length).toBeGreaterThan(0);
    // Proving an absence needs one hold + decode cycle (1700 + 520ms) to pass.
    await page.waitForTimeout(2600);
    expect(await tagline.textContent()).toBe(first);
  });
});

test.describe("keyboard", () => {
  for (const path of ["/", "/about", "/works/unifiedclubs", "/notes", "/notes/jwt-auth-mobile"]) {
    test(`skip link focuses main on ${path}`, async ({ page }) => {
      await gotoReady(page, path);
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Skip to content" });
      await expect(skip).toBeFocused();
      const box = await skip.boundingBox();
      expect(box && box.width > 20 && box.height > 20).toBe(true);
      await page.keyboard.press("Enter");
      await expect(page.locator("main#main")).toBeFocused();
    });
  }

  for (const path of ["/", "/about", "/works", "/contact", "/notes", "/notes/redux-toolkit-context-react-query"]) {
    test(`focus is visible on the first controls of ${path}`, async ({ page }) => {
      await gotoReady(page, path);
      const missing: string[] = [];
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press("Tab");
        const info = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body || el.hasAttribute("data-focus-target")) return null;
          const hasRing = (e: Element) => {
            const s = getComputedStyle(e);
            return (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none";
          };
          const cs = getComputedStyle(el);
          const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
          // Note cards stretch one title link over the card; the indicator is on
          // the card: the accent perimeter trace (mouse) or a ring (touch).
          const card = el.closest("[data-note-card]");
          const trace = card?.querySelector(".wc-trace");
          // Read the trace's end state, not a frame of its 0.7s draw-in.
          trace?.getAnimations().forEach((a) => a.finish());
          const ring =
            cs.boxShadow !== "none" ||
            (!!card && (hasRing(card) || (!!trace && getComputedStyle(trace).opacity === "1" && !card.hasAttribute("data-trace"))));
          const r = el.getBoundingClientRect();
          return {
            label: (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40),
            visible: outline || ring,
            onScreen: r.bottom > 0 && r.top < window.innerHeight && r.width > 0,
          };
        });
        if (!info) continue;
        if (!info.visible) missing.push(`no focus indicator: ${info.label}`);
        if (!info.onScreen) missing.push(`focused off-screen: ${info.label}`);
      }
      expect(missing).toEqual([]);
    });
  }
});

test.describe("axe: Byte's tour bubble", () => {
  test.use({ reducedMotion: "reduce" });
  for (const mode of ["dark", "light"] as const) {
    test(`tour stop (${mode})`, async ({ page }) => {
      await presetTheme(page, { mode });
      await gotoReady(page, "/", { guide: true });
      const tip = page.getByRole("dialog", { name: "Byte" });
      await tip.getByRole("button", { name: "Show me around" }).click({ timeout: 10_000 });
      await expect(tip).toContainText("Stop 1 of 9");
      const results = await new AxeBuilder({ page })
        .include(".byte-tip")
        .include(".byte-pet")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      const blocking = results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`);
      expect(blocking).toEqual([]);
    });
  }
});
