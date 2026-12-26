import { expect, test } from "@playwright/test";
import {
  HOME_SECTIONS,
  LONG_NOTE,
  TABLE_NOTE,
  expectSectionAtTop,
  cardAction,
  gotoReady,
  h1,
  isMobileProject,
  projects,
  site,
  waitForScrollSettled,
} from "./helpers";

const PAGES: { path: string; title: string; heading: string | RegExp }[] = [
  { path: "/", title: site.title, heading: site.name },
  { path: "/about", title: `About | ${site.name}`, heading: `About ${site.name}` },
  { path: "/experience", title: `Experience & Skills | ${site.name}`, heading: /Experience/ },
  { path: "/contact", title: `Contact | ${site.name}`, heading: "Get in touch" },
  { path: "/works", title: `Selected Work | ${site.name}`, heading: "Selected Work" },
  { path: "/notes", title: `Engineering Notes | ${site.name}`, heading: "Engineering Notes" },
  { path: "/privacy", title: `Privacy | ${site.name}`, heading: "What this site does with your data" },
];

test.use({ reducedMotion: "reduce" });

test.describe("routes", () => {
  for (const { path, title, heading } of PAGES) {
    test(`${path} responds 200 with title and a single h1`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
      // Fresh load: exactly one h1 in the whole document.
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(h1(page)).toHaveText(heading);
    });
  }

  test("all case studies render their title from content", async ({ page }) => {
    expect(projects.length).toBeGreaterThanOrEqual(16);
    for (const p of projects) {
      const res = await page.goto(`/works/${p.slug}`);
      expect(res?.status(), p.slug).toBe(200);
      await expect(page).toHaveTitle(`${p.title} | ${site.name}`);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(h1(page)).toHaveText(p.title);
      // Reference breadcrumb shows the slug in lowercase words.
      await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(p.slug.replace(/-/g, " "));
    }
  });

  test("no console errors or uncaught exceptions while loading", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console: ${m.text()}`);
    });
    for (const path of [
      "/",
      "/about",
      "/experience",
      "/contact",
      "/works",
      "/works/unifiedclubs",
      "/notes",
      "/notes?category=firebase-engineering",
      `/notes/${TABLE_NOTE}`,
      `/notes/${LONG_NOTE}`,
      "/privacy",
    ]) {
      await gotoReady(page, path);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    }
    expect(errors).toEqual([]);
  });

  for (const path of ["/nope", "/works/nope", "/notes/nope"]) {
    test(`${path} responds 404 with the not-found page`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
      await expect(page).toHaveTitle(`Page Not Found | ${site.name}`);
      await expect(h1(page)).toHaveText("404 Page Not Found");
      await page.getByRole("link", { name: /home/i }).first().click();
      await expect(page).toHaveURL("/");
    });
  }
});

test("renamed case studies redirect from their old URLs", async ({ request }) => {
  const renamed = {
    "candlestick-expo-dark": "candlestick-night",
    "message-app-v2": "messages-blue",
    "messenger-v3": "messages-glass",
    "contacts-app-v1": "contacts-pine",
    "contacts-app-v2": "contacts-iris",
    "contacts-app-v3": "contacts-calm",
  };
  for (const [from, to] of Object.entries(renamed)) {
    const res = await request.get(`/works/${from}`, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers()["location"], from).toBe(`/works/${to}`);
    expect((await request.get(`/works/${to}`)).status(), to).toBe(200);
  }
});

test.describe("header navigation", () => {
  for (const id of HOME_SECTIONS) {
    test(`header link scrolls to #${id}`, async ({ page }, info) => {
      await gotoReady(page, "/");
      const nav = page.getByRole("navigation", { name: "Primary navigation" });
      if (isMobileProject(info.project.name)) {
        await nav.getByRole("button", { name: "Open navigation menu" }).click();
      }
      const link = nav.locator(`a[href="#${id}"]`).filter({ visible: true }).first();
      await link.click();
      await expectSectionAtTop(page, id);
      // In-page links move focus to the section (lib/scroll focusTarget).
      await expect(page.locator(`section#${id}`)).toBeFocused();
      await expect(page).toHaveURL("/");
    });
  }

  test("hash links land on the section on load", async ({ page }) => {
    await gotoReady(page, "/#skills");
    await waitForScrollSettled(page);
    await expectSectionAtTop(page, "skills");
  });
});

test.describe("footer and breadcrumb links", () => {
  test("footer page links", async ({ page }) => {
    await gotoReady(page, "/");
    const footer = page.getByRole("navigation", { name: "Additional pages" });
    await footer.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL("/about");
    await expect(h1(page)).toHaveText(`About ${site.name}`);

    await gotoReady(page, "/");
    await page.getByRole("navigation", { name: "Additional pages" }).getByRole("link", { name: "Works" }).click();
    await expect(page).toHaveURL("/works");
    await expect(h1(page)).toHaveText("Selected Work");

    await gotoReady(page, "/");
    await page.getByRole("navigation", { name: "Additional pages" }).getByRole("link", { name: "Notes" }).click();
    await expect(page).toHaveURL("/notes");
    await expect(h1(page)).toBeVisible();

    await gotoReady(page, "/");
    await page.getByRole("navigation", { name: "Additional pages" }).getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL("/#contact");
    await expectSectionAtTop(page, "contact");
    await expect(page.locator("section#contact")).toBeFocused();
  });

  test("footer mailto uses the owner email", async ({ page }) => {
    await gotoReady(page, "/about");
    await expect(page.locator("footer a[href^='mailto:']")).toHaveCount(0); // interior pages have no footer
    await gotoReady(page, "/");
    await expect(page.locator("footer a[href^='mailto:']")).toHaveAttribute("href", `mailto:${site.email}`);
  });

  for (const path of ["/about", "/experience", "/contact", "/notes", "/privacy"]) {
    test(`breadcrumb Home link on ${path}`, async ({ page }) => {
      await gotoReady(page, path);
      const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumbs.locator("[aria-current=page]")).toHaveCount(1);
      await crumbs.getByRole("link", { name: "Home" }).click();
      await expect(page).toHaveURL("/");
      await expect(h1(page)).toHaveText(site.name);
    });
  }

  test("case study breadcrumb goes back to /works", async ({ page }) => {
    await gotoReady(page, "/works/docscanner");
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Work" }).click();
    await expect(page).toHaveURL("/works");
    await expect(h1(page)).toHaveText("Selected Work");
  });
});

test.describe("work flow", () => {
  test("works card -> case study -> back", async ({ page }) => {
    const first = projects[0];
    await gotoReady(page, "/works");
    await page.getByRole("link", { name: cardAction("Case study", first.title) }).click();
    await expect(page).toHaveURL(`/works/${first.slug}`);
    await expect(h1(page)).toHaveText(first.title);
    // Case studies open at the top (FUNC-01).
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.goBack();
    await expect(page).toHaveURL("/works");
    await expect(page.getByRole("link", { name: cardAction("Case study", first.title) })).toBeVisible();
  });

  test("home Selected Work carousel reaches every project from its dock", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#projects");
    const dock = section.getByRole("group", { name: "Choose an app" });
    const caseStudy = section.getByRole("link", { name: /^Case study\s*:/ });

    // One dock button per project, in content order; one app is shown at a time.
    await expect(dock.getByRole("button")).toHaveCount(projects.length);
    await expect(caseStudy).toHaveCount(1);

    for (const p of projects) {
      const btn = dock.getByRole("button", { name: p.title, exact: true });
      await btn.click();
      await expect(btn).toHaveAttribute("aria-pressed", "true");
      await expect(section.getByRole("link", { name: cardAction("Case study", p.title) }), p.title).toHaveAttribute(
        "href",
        `/works/${p.slug}`,
      );
    }
  });

  test("home Selected Work carousel moves with Next, Previous and the arrow keys", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#projects");
    const shown = (title: string) => section.getByRole("link", { name: cardAction("Case study", title) });

    await section.getByRole("button", { name: "Next app" }).click();
    await expect(shown(projects[1].title)).toBeVisible();
    await section.getByRole("button", { name: "Previous app" }).click();
    await expect(shown(projects[0].title)).toBeVisible();
    // Wraps around from the first to the last.
    await section.getByRole("button", { name: "Previous app" }).click();
    await expect(shown(projects[projects.length - 1].title)).toBeVisible();

    const stage = section.locator('[aria-roledescription="carousel"]');
    await stage.focus();
    await page.keyboard.press("ArrowRight");
    await expect(shown(projects[0].title)).toBeVisible();
  });

  test("home Selected Work filters by release state", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#projects");
    const dock = section.getByRole("group", { name: "Choose an app" });
    const incoming = projects.filter((p) => p.storeStatus === "incoming");

    const filter = section.getByRole("button", { name: /^Incoming\b/ });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await expect(dock.getByRole("button")).toHaveCount(incoming.length);
    await expect(section.getByRole("link", { name: cardAction("Case study", incoming[0].title) })).toBeVisible();

    await section.getByRole("button", { name: /^All\b/ }).click();
    await expect(dock.getByRole("button")).toHaveCount(projects.length);
  });

  test("home Selected Work links through to the full work index", async ({ page }) => {
    await gotoReady(page, "/");
    await page.locator("#projects").getByRole("link", { name: "All case studies" }).click();
    await expect(page).toHaveURL("/works");
    await expect(page.getByRole("link", { name: /^Case study\s*:/ })).toHaveCount(projects.length);
  });

  test("related project links navigate between case studies", async ({ page }) => {
    await gotoReady(page, "/works/scaniz");
    const related = page.getByRole("complementary").getByRole("link").first();
    const href = await related.getAttribute("href");
    expect(href).toMatch(/^\/works\/[a-z-]+$/);
    await related.click();
    await expect(page).toHaveURL(href!);
    await expect(h1(page)).toHaveText(projects.find((p) => `/works/${p.slug}` === href)!.title);
  });
});
