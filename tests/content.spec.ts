import { expect, test } from "@playwright/test";
import { skills } from "@/content/skills";
import { liveProjects } from "@/content/projects";
import { ALL_ROUTES, gotoReady, isMobileProject, projects, site } from "./helpers";

test.use({ reducedMotion: "reduce" });

/**
 * Strings belonging to the owners of the sites this portfolio takes design
 * cues from. The layout and feature set may be borrowed; their identities,
 * employers, products and metrics may not. Keep this list growing whenever a
 * new reference is used.
 */
const REFERENCE_STRINGS = [
  // mhabir.dev (layout reference)
  /Mehedi/i,
  /Hasan/i,
  /Dhaka/i,
  /\bLLMs?\b/,
  /mhabir/i,
  // gowthamdev.vercel.app (section and feature reference)
  /Gowtham/i,
  /gowthamdev/i,
  /Jaganthan/i,
  /e-?Khool/i,
  /\bAira\b/i,
  /Resbee/i,
  /Radaz/i,
  /MAAZTER/i,
  /Purple Info/i,
  /Kongu/i,
  /InviteForYou/i,
  /Pen Fight/i,
  /Jewel Billing/i,
  /Sri Hari/i,
  /Tamil Nadu/i,
  /\bTVET\b/i,
  /\bAAEB\b/i,
  /Nautical Guyd/i,
  /OptiLearn/i,
  /UniLiv/i,
  /Magic Billion/i,
];
/** Private details from the resume that must never be published. */
const PRIVATE_STRINGS = [/9106054269/, /Punagam/i, /Vikram/i];
/** Indian mobile numbers in visible text: optional +91, then 10 digits (spaces/dashes allowed). */
const PHONE = /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/;

test.describe("stats", () => {
  test("stat values are derived from content", () => {
    const byLabel = Object.fromEntries(site.stats.map((s) => [s.label, s.value]));
    expect(byLabel["Building apps since"]).toBe(site.careerStart);
    expect(byLabel["Apps live on the stores"]).toBe(liveProjects.length);
    expect(byLabel["Apps & projects"]).toBe(projects.length);
    expect(byLabel["Firebase services integrated"]).toBe(skills.find((g) => g.title === "Firebase")?.items.length);
  });

  test("home stats band shows the content values", async ({ page }) => {
    await gotoReady(page, "/");
    for (const s of site.stats) {
      const item = page.locator("li").filter({ hasText: s.label });
      await expect(item).toHaveCount(1);
      await item.scrollIntoViewIfNeeded();
      // Screen-reader value and the settled visual value.
      await expect(item.locator(".sr-only")).toHaveText(`${s.value}${s.suffix}`);
      await expect(item.locator("[aria-hidden=true]").first()).toHaveText(
        `${String(s.value).padStart(2, "0")}${s.suffix}`,
      );
    }
  });
});

test.describe("owner facts", () => {
  test("no reference-site or private strings on any route", async ({ page }) => {
    // Loops over every route (46 and growing): more than the default 60s on a busy machine.
    test.slow();
    for (const path of ALL_ROUTES) {
      await page.goto(path);
      const htmlText = await page.content();
      const visible = await page.locator("body").innerText();
      for (const re of [...REFERENCE_STRINGS, ...PRIVATE_STRINGS]) {
        expect(htmlText, `${path} should not contain ${re}`).not.toMatch(re);
      }
      expect(visible, `${path} shows a phone number`).not.toMatch(PHONE);
      await expect(page.locator("a[href^='tel:']"), path).toHaveCount(0);
    }
  });

  test("email is the owner's on home and contact", async ({ page }) => {
    for (const path of ["/", "/contact"]) {
      await gotoReady(page, path);
      await expect(page.getByText(site.email).first()).toBeAttached();
      await expect(page.locator(`a[href="mailto:${site.email}"]`).first()).toBeAttached();
    }
  });

  test('header status pill reads "GET IN TOUCH"', async ({ page }, info) => {
    await gotoReady(page, "/");
    const pill = page.locator("header a[href^='mailto:']", { hasText: "GET IN TOUCH" });
    await expect(pill).toHaveCount(1);
    await expect(pill).toHaveText("GET IN TOUCH");
    await expect(pill).toHaveAttribute("href", `mailto:${site.email}`);
    // The pill is shown from xl (1280px) up.
    if (!isMobileProject(info.project.name)) await expect(pill).toBeVisible();
    expect(await page.content()).not.toMatch(/open to work/i);
  });

  test("LinkedIn is absent while not provided", async ({ page }) => {
    test.skip(site.social.linkedin !== null, "owner supplied a LinkedIn URL");
    for (const path of ["/", "/about", "/contact", "/experience"]) {
      await gotoReady(page, path);
      await expect(page.locator("a[href*='linkedin.com' i]"), path).toHaveCount(0);
      await expect(page.getByRole("link", { name: /linkedin/i }), path).toHaveCount(0);
      const jsonLd = await page.locator("script[type='application/ld+json']").allTextContents();
      expect(jsonLd.join("\n"), path).not.toMatch(/linkedin/i);
    }
  });

  test("GitHub links use the owner profile", async ({ page }) => {
    await gotoReady(page, "/");
    const hrefs = await page
      .locator("a[href*='github.com']")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) expect(href).toMatch(/^https:\/\/github\.com\/yuvrajbaldaniya11(\/|$)/);
  });
});
