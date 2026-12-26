import { expect, test, type Page } from "@playwright/test";
import { NAV_ITEMS } from "@/components/layout/nav";
import {
  ALL_ROUTES,
  NOTE_ROUTES,
  STATIC_ROUTES,
  expectSectionAtTop,
  cardAction,
  featuredNotes,
  gotoReady,
  h1,
  isMobileProject,
  pad2,
  projects,
  site,
} from "./helpers";

// Animations off so state changes are immediate; tests wait on states, not time.
test.use({ reducedMotion: "reduce" });

const html = (page: Page) => page.locator("html");
const visible = (page: Page, name: string | RegExp, role: "button" | "link" = "button") =>
  page.getByRole(role, { name }).filter({ visible: true }).first();

test.describe("theme controls", () => {
  test("color mode toggle persists across reloads", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(html(page)).toHaveAttribute("data-color-mode", "dark");
    await visible(page, "Switch to light mode").click();
    await expect(html(page)).toHaveAttribute("data-color-mode", "light");
    const bgLight = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-color-mode", "light");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(bgLight);
    await visible(page, "Switch to dark mode").click();
    await expect(html(page)).toHaveAttribute("data-color-mode", "dark");

    // The stored mode also applies on interior pages.
    await gotoReady(page, "/about");
    await expect(html(page)).toHaveAttribute("data-color-mode", "dark");
  });

  test("accent palette persists across reloads", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(html(page)).toHaveAttribute("data-accent", "green");
    const trigger = visible(page, "Choose accent color");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const violet = page.getByRole("button", { name: "Violet" });
    await violet.click();
    await expect(html(page)).toHaveAttribute("data-accent", "purple");

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-accent", "purple");
    await gotoReady(page, "/works");
    await expect(html(page)).toHaveAttribute("data-accent", "purple");
  });

  test("Pause animations switch freezes loops and persists", async ({ page }, info) => {
    await gotoReady(page, "/");
    if (isMobileProject(info.project.name)) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
    }
    const pause = visible(page, "Pause animations");
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    await expect(html(page)).toHaveAttribute("data-motion", "off");
    await expect(pause).toHaveAttribute("aria-pressed", "true");
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === "running").length,
    );
    expect(running).toBe(0);

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-motion", "off");
  });
});

test.describe("mobile menu", () => {
  test.beforeEach(({}, info) => {
    test.skip(!isMobileProject(info.project.name), "the hamburger menu only shows below lg");
  });

  test("opens, closes on Escape, and navigates", async ({ page }) => {
    await gotoReady(page, "/");
    const toggle = page.getByRole("button", { name: "Open navigation menu" });
    await toggle.click();
    const close = page.getByRole("button", { name: "Close navigation menu" });
    await expect(close).toHaveAttribute("aria-expanded", "true");
    const menu = page.locator(`#${await close.getAttribute("aria-controls")}`);
    await expect(menu).toBeVisible();
    // First link gets focus on open.
    await expect(menu.getByRole("link").first()).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeFocused();

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    // Driven off the nav definition so renaming a section cannot silently rot
    // this test. Not the first item: that one already has focus on open.
    const target = NAV_ITEMS[2];
    await menu.getByRole("link", { name: target.label, exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toHaveAttribute("aria-expanded", "false");
    await expectSectionAtTop(page, target.id);
  });

  test("closes when focus leaves it", async ({ page }) => {
    await gotoReady(page, "/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const close = page.getByRole("button", { name: "Close navigation menu" });
    const menu = page.locator(`#${await close.getAttribute("aria-controls")}`);
    await expect(menu).toBeVisible();
    // Tab past every control in the menu.
    for (let i = 0; i < 20 && (await menu.isVisible()); i++) await page.keyboard.press("Tab");
    await expect(menu).toBeHidden();
  });
});

test.describe("project details modal", () => {
  test("opens, pages with arrows, closes on Escape and returns focus", async ({ page }) => {
    await gotoReady(page, "/works");
    const trigger = page.getByRole("button", { name: cardAction("Details", projects[0].title) });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toHaveAccessibleName(projects[0].title);
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(projects[0].title);
    await expect(dialog.getByRole("button", { name: "Close details" })).toBeFocused();
    // Page scroll is locked while open.
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe("hidden");

    // The dialog is labelled by the current slide's title; the outgoing slide
    // must finish its exit (one heading left).
    const slideTitle = dialog.getByRole("heading", { level: 2 });
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toHaveAccessibleName(projects[1].title);
    await expect(slideTitle).toHaveCount(1);
    await expect(slideTitle).toHaveText(projects[1].title);
    await page.keyboard.press("ArrowLeft");
    await expect(dialog).toHaveAccessibleName(projects[0].title);
    await page.keyboard.press("ArrowLeft");
    await expect(dialog).toHaveAccessibleName(projects[projects.length - 1].title);
    await expect(slideTitle).toHaveCount(1);
    await expect(slideTitle).toHaveText(projects[projects.length - 1].title);

    // Tab stays inside the dialog.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("close button and home carousel", async ({ page }) => {
    await gotoReady(page, "/");
    const featured = projects.filter((p) => p.featured);
    const section = page.locator("#projects");
    // The carousel shows one app at a time: pick it from the dock first.
    const pick = section.getByRole("group", { name: "Choose an app" }).getByRole("button", { name: featured[1].title, exact: true });
    await pick.scrollIntoViewIfNeeded();
    await pick.click();
    const trigger = section.getByRole("button", { name: cardAction("Details", featured[1].title) });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAccessibleName(featured[1].title);
    await dialog.getByRole("button", { name: "Close details" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe("home widgets", () => {
  test("notes carousel next/prev updates the counter", async ({ page }) => {
    const total = featuredNotes.length;
    expect(total).toBeGreaterThan(1);
    await gotoReady(page, "/");
    const section = page.locator("#notes");
    await section.scrollIntoViewIfNeeded();
    const next = section.getByRole("button", { name: "Next notes" });
    const prev = section.getByRole("button", { name: "Previous notes" });
    const live = section.locator("[aria-live=polite]");
    const first = `Note 1 of ${total}`;
    await expect(live).toHaveText(first);
    await expect(section.getByText(`01 / ${pad2(total)}`)).toBeVisible();
    await expect(prev).toHaveAttribute("aria-disabled", "true");

    await next.click();
    await expect(live).not.toHaveText(first);
    await expect(live).toHaveText(new RegExp(`^Note ([2-9]|[1-9]\\d) of ${total}$`));
    await expect(section.getByText(new RegExp(`^\\d{2} / ${pad2(total)}$`))).not.toHaveText(`01 / ${pad2(total)}`);
    await expect(prev).not.toHaveAttribute("aria-disabled", "true");

    // Paging forward reaches the last card and disables "Next".
    for (let i = 0; i < total && !(await next.getAttribute("aria-disabled")); i++) {
      await next.click();
      await page.waitForTimeout(50);
    }
    await expect(next).toHaveAttribute("aria-disabled", "true");

    for (let i = 0; i < total && !(await prev.getAttribute("aria-disabled")); i++) {
      await prev.click();
      await page.waitForTimeout(50);
    }
    await expect(live).toHaveText(first);
    await expect(section.getByText(`01 / ${pad2(total)}`)).toBeVisible();
  });

  test("notes carousel cards link to their articles and All notes goes to /notes", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#notes");
    await section.scrollIntoViewIfNeeded();
    const cards = section.locator("#notes-track article");
    await expect(cards).toHaveCount(featuredNotes.length);
    for (const [i, note] of featuredNotes.entries()) {
      const card = cards.nth(i);
      await expect(card).toHaveAccessibleName(note.title);
      await expect(card.getByRole("link", { name: note.title })).toHaveAttribute("href", `/notes/${note.slug}`);
    }
    // The first card's stretched title link opens the article.
    await cards.first().getByRole("link").click();
    await expect(page).toHaveURL(`/notes/${featuredNotes[0].slug}`);
    await expect(h1(page)).toHaveText(featuredNotes[0].title);

    await gotoReady(page, "/");
    const all = page.locator("#notes").getByRole("link", { name: "All notes" });
    await all.scrollIntoViewIfNeeded();
    await expect(all).toHaveAttribute("href", "/notes");
    await all.click();
    await expect(page).toHaveURL("/notes");
    await expect(h1(page)).toHaveText("Engineering Notes");
  });

  test("App Dash starts, pauses, resumes and ends with Play again", async ({ page }) => {
    await gotoReady(page, "/");
    const game = page.locator("#games");
    const stage = game.locator(".ad-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage).toHaveAttribute("data-phase", "ready");

    await game.getByRole("button", { name: "Play" }).click();
    await expect(stage).toHaveAttribute("data-phase", "run");
    await expect(stage).toBeFocused();

    await game.getByRole("button", { name: "Pause" }).click();
    await expect(stage).toHaveAttribute("data-phase", "paused");
    await game.getByRole("button", { name: "Resume" }).first().click();
    await expect(stage).toHaveAttribute("data-phase", "run");

    // Without jumping, the first bug ends the run within a few seconds.
    await expect(stage).toHaveAttribute("data-phase", "over", { timeout: 20_000 });
    await expect(game.getByRole("button", { name: "Play again" })).toBeVisible();
    await expect(game.locator("dl")).not.toContainText("–");

    // Space restarts while the game has focus, without scrolling the page.
    await stage.focus();
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("Space");
    await expect(stage).toHaveAttribute("data-phase", "run");
    expect(await page.evaluate(() => window.scrollY)).toBe(y);
  });

  test("Byte introduces itself, tours the sections, pauses on scroll and can be hidden", async ({ page }) => {
    await gotoReady(page, "/", { guide: true });
    const tip = page.getByRole("dialog", { name: "Byte" });
    await expect(tip).toContainText("Hi, I'm Byte", { timeout: 8000 });

    await tip.getByRole("button", { name: "Show me around" }).click();
    await expect(tip).toContainText("Stop 1 of 9");
    await expect(tip.getByRole("button", { name: "Next" })).toBeFocused();
    await tip.getByRole("button", { name: "Next" }).click();
    await expect(tip).toContainText("Stop 2 of 9");
    await expect.poll(() => page.evaluate(() => document.getElementById("pipeline")!.getBoundingClientRect().top)).toBeLessThan(200);
    await tip.getByRole("button", { name: "Back" }).click();
    await expect(tip).toContainText("Stop 1 of 9");

    // Scrolling by hand hands control back to the visitor.
    await page.mouse.wheel(0, 300);
    await expect(tip).toContainText("Tour paused at 1/9");
    await tip.getByRole("button", { name: "Resume" }).click();
    await expect(tip).toContainText("Stop 1 of 9");

    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
    await page.getByRole("button", { name: /^Byte, the site guide/ }).click();
    await tip.getByRole("button", { name: "Hide Byte" }).click();
    await expect(page.getByRole("button", { name: "Bring Byte back" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Bring Byte back" })).toBeVisible();
  });

  test('"View my work" goes to /works', async ({ page }) => {
    await gotoReady(page, "/");
    const cta = page.getByRole("link", { name: "View my work" });
    await expect(cta).toHaveAttribute("href", "/works");
    await cta.click();
    await expect(page).toHaveURL("/works");
    await expect(h1(page)).toHaveText("Selected Work");
  });
});

test.describe("links", () => {
  test("mailto and resume links point at the owner's details", async ({ page, request }) => {
    let resumeLinks = 0;
    for (const path of STATIC_ROUTES) {
      await gotoReady(page, path);
      const mailtos = await page.locator("a[href^='mailto:']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      for (const href of mailtos) expect(href, path).toBe(`mailto:${site.email}`);
      const resumes = await page
        .locator("a[href$='.pdf']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      for (const href of resumes) expect(href, path).toBe(site.resume);
      resumeLinks += resumes.length;
    }
    expect(resumeLinks).toBeGreaterThan(0);
    const pdf = await request.get(site.resume!);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toContain("application/pdf");
  });

  test('no placeholder href="#" or empty hrefs on any route', async ({ page }) => {
    // Loops over every route (46 and growing): more than the default 60s on a busy machine.
    test.slow();
    for (const path of ALL_ROUTES) {
      await page.goto(path);
      const bad = await page
        .locator("a[href='#'], a[href=''], a[href^='javascript:']")
        .evaluateAll((as) => as.map((a) => a.outerHTML.slice(0, 120)));
      expect(bad, path).toEqual([]);
    }
  });

  test("external links open safely in a new tab", async ({ page }) => {
    // Loops over 29 routes: can exceed the default 60s on a busy machine.
    test.slow();
    let external = 0;
    for (const path of ["/", "/contact", "/works/task-manager", "/notes", ...NOTE_ROUTES]) {
      await page.goto(path);
      const unsafe = await page.locator("a[target=_blank]").evaluateAll((as) =>
        as.filter((a) => !/noopener/.test(a.getAttribute("rel") ?? "")).map((a) => a.getAttribute("href")),
      );
      expect(unsafe, path).toEqual([]);
      // Links to other origins open in a new tab (and so are covered above).
      const sameTab = await page.locator("a[href^='http']").evaluateAll((as) =>
        as
          .filter((a) => new URL(a.getAttribute("href")!).origin !== location.origin && a.getAttribute("target") !== "_blank")
          .map((a) => a.getAttribute("href")),
      );
      expect(sameTab, path).toEqual([]);
      external += await page.locator("main a[target=_blank]").count();
    }
    expect(external).toBeGreaterThan(0);
  });
});
