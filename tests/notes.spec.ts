import { expect, test, type Page } from "@playwright/test";
import type { NoteCategory } from "@/content/types";
import { categorySlug } from "@/components/notes/categories";
import { META_DESCRIPTION_MAX, metaDescription } from "@/components/seo/description";
import { absoluteUrl } from "@/lib/seo";
import { LONG_NOTE, TABLE_NOTE, gotoReady, h1, isMobileProject, notes, site, waitForScrollSettled } from "./helpers";

// Engineering Notes: /notes listing, category filter, /notes/<slug> articles.

test.use({ reducedMotion: "reduce" });

/** Categories in first-appearance order, as /notes lists them. */
const CATEGORIES = [...new Set(notes.map((n) => n.category))] as NoteCategory[];
const inCategory = (c: NoteCategory) => notes.filter((n) => n.category === c);

const breadcrumb = (page: Page) => page.getByRole("navigation", { name: "Breadcrumb" });
const filterGroup = (page: Page) => page.getByRole("group", { name: "Filter notes by category" });
/** Filter chip by its visible label (the accessible name adds "(N notes)"). */
const chip = (page: Page, label: string) =>
  filterGroup(page).getByRole("button", { name: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s`) });
const visibleCards = (page: Page) => page.locator("[data-note-card]").filter({ visible: true });

/** All JSON-LD objects on the page. */
async function jsonLd(page: Page): Promise<Record<string, unknown>[]> {
  const raw = await page.locator("script[type='application/ld+json']").allTextContents();
  return raw.flatMap((t) => {
    const v = JSON.parse(t);
    return Array.isArray(v) ? v : v["@graph"] ? v["@graph"] : [v];
  });
}

test.describe("notes routes", () => {
  test("/notes responds 200 with every article card", async ({ page }) => {
    const res = await page.goto("/notes");
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(`Engineering Notes | ${site.name}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(h1(page)).toHaveText("Engineering Notes");
    await expect(page.locator("[data-note-card]")).toHaveCount(notes.length);
    for (const n of notes) {
      await expect(page.locator(`[data-note-card] a[href="/notes/${n.slug}"]`), n.slug).toHaveCount(1);
    }
    // One h2 per category, in content order.
    await expect(page.locator("main h2")).toHaveText(CATEGORIES.map((c) => new RegExp(`^${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)));
  });

  test("every article responds 200 with its title as the single h1", async ({ page }) => {
    // Loops over every article: can exceed the default 60s on a busy machine.
    test.slow();
    for (const n of notes) {
      const res = await page.goto(`/notes/${n.slug}`);
      expect(res?.status(), n.slug).toBe(200);
      await expect(page).toHaveTitle(`${n.title} | ${site.name}`);
      await expect(page.locator("h1"), n.slug).toHaveCount(1);
      await expect(h1(page)).toHaveText(n.title);
    }
  });

  test("/notes/nope responds 404 with the not-found page", async ({ page }) => {
    const res = await page.goto("/notes/nope");
    expect(res?.status()).toBe(404);
    await expect(page).toHaveTitle(`Page Not Found | ${site.name}`);
    await expect(h1(page)).toHaveText("404 Page Not Found");
  });

  test("sitemap lists /notes and every article", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toContain(absoluteUrl("/notes"));
    for (const n of notes) expect(locs, n.slug).toContain(absoluteUrl(`/notes/${n.slug}`));
    expect(new Set(locs).size).toBe(locs.length);
  });
});

test.describe("article navigation", () => {
  test("previous/next links follow content order", async ({ page }) => {
    const pager = (p: Page) => p.getByRole("navigation", { name: "More articles" });
    // First article: next only.
    await gotoReady(page, `/notes/${notes[0].slug}`);
    await expect(pager(page).locator("a[rel=prev]")).toHaveCount(0);
    await expect(pager(page).locator("a[rel=next]")).toHaveAttribute("href", `/notes/${notes[1].slug}`);
    await pager(page).locator("a[rel=next]").click();
    await expect(page).toHaveURL(`/notes/${notes[1].slug}`);
    await expect(h1(page)).toHaveText(notes[1].title);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await pager(page).locator("a[rel=prev]").click();
    await expect(page).toHaveURL(`/notes/${notes[0].slug}`);
    await expect(h1(page)).toHaveText(notes[0].title);

    // Last article: previous only.
    const last = notes.length - 1;
    await gotoReady(page, `/notes/${notes[last].slug}`);
    await expect(pager(page).locator("a[rel=next]")).toHaveCount(0);
    await expect(pager(page).locator("a[rel=prev]")).toHaveAttribute("href", `/notes/${notes[last - 1].slug}`);
  });

  test("every article's pager and related links point at the right articles", async ({ page }) => {
    // Loops over every article: can exceed the default 60s on a busy machine.
    test.slow();
    for (const [i, n] of notes.entries()) {
      await page.goto(`/notes/${n.slug}`);
      const pager = page.getByRole("navigation", { name: "More articles" });
      await expect(pager.locator("a[rel=prev]"), n.slug).toHaveCount(i > 0 ? 1 : 0);
      await expect(pager.locator("a[rel=next]"), n.slug).toHaveCount(i < notes.length - 1 ? 1 : 0);
      if (i > 0) await expect(pager.locator("a[rel=prev]")).toHaveAttribute("href", `/notes/${notes[i - 1].slug}`);
      if (i < notes.length - 1)
        await expect(pager.locator("a[rel=next]")).toHaveAttribute("href", `/notes/${notes[i + 1].slug}`);

      const expected = inCategory(n.category)
        .filter((r) => r.slug !== n.slug)
        .slice(0, 4)
        .map((r) => `/notes/${r.slug}`);
      const related = page.getByRole("complementary", { name: `More in ${n.category}` });
      if (expected.length === 0) {
        await expect(related, n.slug).toHaveCount(0);
        continue;
      }
      const hrefs = await related.getByRole("link").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      expect(hrefs, n.slug).toEqual(expected);

      // Category eyebrow links to the filtered listing.
      await expect(page.locator("main a.art-eyebrow-link"), n.slug).toHaveAttribute(
        "href",
        `/notes?category=${categorySlug(n.category)}`,
      );
    }
  });

  test("related link navigates to another article in the category", async ({ page }) => {
    const note = notes.find((n) => n.slug === LONG_NOTE)!;
    await gotoReady(page, `/notes/${note.slug}`);
    const link = page.getByRole("complementary", { name: `More in ${note.category}` }).getByRole("link").first();
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page).toHaveURL(href!);
    const target = notes.find((n) => `/notes/${n.slug}` === href)!;
    expect(target.category).toBe(note.category);
    await expect(h1(page)).toHaveText(target.title);
  });

  test("article breadcrumb: Notes → /notes → Home", async ({ page }) => {
    const note = notes.find((n) => n.slug === TABLE_NOTE)!;
    await gotoReady(page, `/notes/${note.slug}`);
    await expect(breadcrumb(page).locator("[aria-current=page]")).toHaveText(note.title);
    await breadcrumb(page).getByRole("link", { name: "Notes" }).click();
    await expect(page).toHaveURL("/notes");
    await expect(h1(page)).toHaveText("Engineering Notes");
    await expect(breadcrumb(page).locator("[aria-current=page]")).toHaveText("Notes");
    await breadcrumb(page).getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL("/");
    await expect(h1(page)).toHaveText(site.name);
  });

  test('"All notes" link at the end of an article goes to /notes', async ({ page }) => {
    await gotoReady(page, `/notes/${notes[3].slug}`);
    await page.locator("main").getByRole("link", { name: "All notes", exact: true }).click();
    await expect(page).toHaveURL("/notes");
    await expect(visibleCards(page)).toHaveCount(notes.length);
  });

  test("category eyebrow opens /notes filtered to that category", async ({ page }) => {
    const note = notes.find((n) => n.slug === LONG_NOTE)!;
    await gotoReady(page, `/notes/${note.slug}`);
    await page.locator("main a.art-eyebrow-link").click();
    await expect(page).toHaveURL(`/notes?category=${categorySlug(note.category)}`);
    await expect(chip(page, note.category)).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(inCategory(note.category).length);
  });
});

test.describe("notes category filter", () => {
  test("each category shows only its cards and updates the URL", async ({ page }) => {
    await gotoReady(page, "/notes");
    await expect(filterGroup(page).getByRole("button")).toHaveCount(CATEGORIES.length + 1);
    await expect(chip(page, "All")).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(notes.length);
    const status = page.getByRole("status").filter({ hasText: /^Showing/ });
    await expect(status).toHaveText(`Showing all ${notes.length} notes`);

    for (const c of CATEGORIES) {
      const expected = inCategory(c);
      await chip(page, c).click();
      await expect(page).toHaveURL(`/notes?category=${categorySlug(c)}`);
      await expect(chip(page, c)).toHaveAttribute("aria-pressed", "true");
      await expect(filterGroup(page).locator("button[aria-pressed=true]")).toHaveCount(1);
      await expect(visibleCards(page), c).toHaveCount(expected.length);
      const hrefs = await visibleCards(page)
        .locator("h3 a")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
      expect(hrefs, c).toEqual(expected.map((n) => `/notes/${n.slug}`));
      await expect(status).toHaveText(`Showing ${expected.length} notes in ${c}`);
    }

    await chip(page, "All").click();
    await expect(page).toHaveURL("/notes");
    await expect(chip(page, "All")).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(notes.length);
  });

  test("a filtered view survives a reload and All resets it", async ({ page }) => {
    const c = CATEGORIES[3];
    await gotoReady(page, "/notes");
    await chip(page, c).click();
    await expect(page).toHaveURL(`/notes?category=${categorySlug(c)}`);
    await page.reload();
    await page.waitForFunction(() => (window as unknown as { __ybMounted?: boolean }).__ybMounted === true);
    await expect(chip(page, c)).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(inCategory(c).length);

    await chip(page, "All").click();
    await expect(page).toHaveURL("/notes");
    await page.reload();
    await expect(visibleCards(page)).toHaveCount(notes.length);
  });

  test("a direct ?category= link is applied; an unknown one shows everything", async ({ page }) => {
    const c = CATEGORIES[CATEGORIES.length - 1];
    await gotoReady(page, `/notes?category=${categorySlug(c)}`);
    await expect(chip(page, c)).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(inCategory(c).length);

    await gotoReady(page, "/notes?category=nope");
    await expect(chip(page, "All")).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(notes.length);
  });

  test("works from the keyboard", async ({ page }) => {
    await gotoReady(page, "/notes");
    await chip(page, "All").focus();
    await expect(chip(page, "All")).toBeFocused();
    // Tab to the second category chip and press Enter, then Space on the first.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(chip(page, CATEGORIES[1])).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(chip(page, CATEGORIES[1])).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(inCategory(CATEGORIES[1]).length);
    await expect(page).toHaveURL(`/notes?category=${categorySlug(CATEGORIES[1])}`);

    await page.keyboard.press("Shift+Tab");
    await expect(chip(page, CATEGORIES[0])).toBeFocused();
    await page.keyboard.press("Space");
    await expect(chip(page, CATEGORIES[0])).toHaveAttribute("aria-pressed", "true");
    await expect(visibleCards(page)).toHaveCount(inCategory(CATEGORIES[0]).length);

    // The first visible card is the next tab stop after the chips.
    await chip(page, CATEGORIES[CATEGORIES.length - 1]).focus();
    await page.keyboard.press("Tab");
    const focusedHref = await page.evaluate(() => document.activeElement?.getAttribute("href"));
    expect(focusedHref).toBe(`/notes/${inCategory(CATEGORIES[0])[0].slug}`);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(`/notes/${inCategory(CATEGORIES[0])[0].slug}`);
  });
});

test.describe("article content and SEO", () => {
  for (const n of notes) {
    test(`/notes/${n.slug}`, async ({ page }) => {
      await page.goto(`/notes/${n.slug}`);
      const main = page.locator("main");

      // Heading, lede and reading time.
      await expect(h1(page)).toHaveText(n.title);
      await expect(main.getByText(n.summary, { exact: true }).first()).toBeVisible();
      const readingTime = main.getByText(/^\d+ min read$/);
      await expect(readingTime).toHaveCount(1);
      await expect(readingTime).toBeVisible();

      // Body: no placeholder, h2 sections, every TOC link targets a heading with the same text.
      await expect(main.getByText("This article is being written")).toHaveCount(0);
      const h2s = main.locator(".art-prose h2");
      expect(await h2s.count()).toBeGreaterThan(1);
      const toc = page.locator("nav[aria-labelledby=toc-title] a");
      await expect(toc).toHaveCount(await h2s.count());
      const pairs = await toc.evaluateAll((as) =>
        as.map((a) => {
          const id = decodeURIComponent(a.getAttribute("href")!.slice(1));
          const target = document.getElementById(id);
          return { link: a.textContent?.trim(), target: target?.tagName ?? null, text: target?.textContent?.trim() };
        }),
      );
      for (const p of pairs) {
        expect(p.target, p.link).toBe("H2");
        expect(p.text).toBe(p.link);
      }
      // Heading ids are unique.
      const ids = await main.locator("[id]").evaluateAll((els) => els.map((e) => e.id));
      expect(ids.length).toBe(new Set(ids).size);

      // Code: every block has a copy button; TS/JS/JSON blocks are highlighted.
      const figures = main.locator("figure.art-code");
      const blocks = await figures.count();
      await expect(main.locator("figure.art-code .art-copy")).toHaveCount(blocks);
      const unhighlighted = await figures.evaluateAll((fs) =>
        fs
          .filter((f) => ["ts", "tsx", "js", "jsx", "json"].includes(f.getAttribute("data-lang") ?? ""))
          .filter((f) => f.querySelectorAll("pre code span[class*='sh__']").length === 0)
          .map((f) => f.getAttribute("data-lang")),
      );
      expect(unhighlighted).toEqual([]);

      // Links: no placeholders; external ones open safely.
      await expect(page.locator("a[href='#'], a[href=''], a[href^='javascript:']")).toHaveCount(0);
      const unsafe = await main.locator("a[href^='http']").evaluateAll((as) =>
        as
          .filter((a) => a.getAttribute("target") !== "_blank" || !/noopener/.test(a.getAttribute("rel") ?? ""))
          .map((a) => a.getAttribute("href")),
      );
      expect(unsafe).toEqual([]);
      // Internal note links resolve to known articles.
      const internal = await main
        .locator(".art-prose a[href^='/notes/']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("href")!.split("#")[0]));
      for (const href of internal) expect(notes.map((x) => `/notes/${x.slug}`), href).toContain(href);

      // SEO: description, canonical, JSON-LD.
      await expect(page).toHaveTitle(`${n.title} | ${site.name}`);
      const description = await page.locator("meta[name=description]").getAttribute("content");
      expect(description?.length).toBeGreaterThan(50);
      expect(description!.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
      // The summary, signed when there is room (app/notes/[slug]/page.tsx).
      const signed = `${n.summary} By ${site.name}.`;
      expect(description).toBe(metaDescription(signed.length <= META_DESCRIPTION_MAX ? signed : n.summary));
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", absoluteUrl(`/notes/${n.slug}`));
      await expect(page.locator("meta[property='og:type']")).toHaveAttribute("content", "article");

      const ld = await jsonLd(page);
      const article = ld.find((d) => d["@type"] === "TechArticle");
      expect(article, "TechArticle JSON-LD").toBeTruthy();
      expect(article!.headline).toBe(n.title);
      expect(article!.url).toBe(absoluteUrl(`/notes/${n.slug}`));
      expect(article!.articleSection).toBe(n.category);
      expect(JSON.stringify(ld)).not.toMatch(/datePublished/);
      const crumbs = ld.find((d) => d["@type"] === "BreadcrumbList") as
        | { itemListElement: { position: number; name: string; item: string }[] }
        | undefined;
      expect(crumbs, "BreadcrumbList JSON-LD").toBeTruthy();
      expect(crumbs!.itemListElement.map((i) => [i.position, i.name, i.item])).toEqual([
        [1, "Home", absoluteUrl("/")],
        [2, "Engineering Notes", absoluteUrl("/notes")],
        [3, n.title, absoluteUrl(`/notes/${n.slug}`)],
      ]);
    });
  }

  test("/notes SEO: description, canonical and breadcrumb JSON-LD", async ({ page }) => {
    await page.goto("/notes");
    const description = await page.locator("meta[name=description]").getAttribute("content");
    expect(description!.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", absoluteUrl("/notes"));
    const crumbs = (await jsonLd(page)).find((d) => d["@type"] === "BreadcrumbList") as {
      itemListElement: { name: string }[];
    };
    expect(crumbs.itemListElement.map((i) => i.name)).toEqual(["Home", "Engineering Notes"]);
  });

  test("reading time on the article matches its card on /notes", async ({ page }) => {
    await page.goto("/notes");
    const cardTimes = Object.fromEntries(
      await page.locator("[data-note-card]").evaluateAll((cards) =>
        cards.map((c) => [
          c.querySelector("h3 a")!.getAttribute("href"),
          (c.textContent ?? "").match(/(\d+) min read/)?.[1] ?? null,
        ]),
      ),
    );
    for (const n of [notes[0], notes.find((x) => x.slug === TABLE_NOTE)!, notes.find((x) => x.slug === LONG_NOTE)!]) {
      await page.goto(`/notes/${n.slug}`);
      // `.first()` for the same reason as the `h1` helper: a client navigation
      // keeps the previous article mounted but hidden (React Activity), so an
      // unscoped match can resolve to two under parallel load.
      await expect(page.locator("main").getByText(/^\d+ min read$/).first()).toHaveText(
        `${cardTimes[`/notes/${n.slug}`]} min read`,
      );
    }
  });

  test("at least one code block renders highlighted tokens", async ({ page }) => {
    await page.goto(`/notes/${LONG_NOTE}`);
    const tokens = page.locator("figure.art-code pre code span[class*='sh__token']");
    expect(await tokens.count()).toBeGreaterThan(10);
    // Tokens are coloured differently from plain text.
    const colors = await tokens.evaluateAll((els) => new Set(els.map((e) => getComputedStyle(e).color)).size);
    expect(colors).toBeGreaterThan(1);
  });

  test("table renders with header cells", async ({ page }) => {
    await page.goto(`/notes/${TABLE_NOTE}`);
    const table = page.locator("main .art-table table").first();
    await expect(table).toBeVisible();
    expect(await table.locator("thead th[scope=col]").count()).toBeGreaterThan(1);
    expect(await table.locator("tbody tr").count()).toBeGreaterThan(1);
  });

  test("copy button copies the code and announces it", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await gotoReady(page, `/notes/${LONG_NOTE}`);
    const figure = page.locator("figure.art-code").first();
    const button = figure.getByRole("button", { name: /^Copy .+ code$/ });
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(button).toHaveAttribute("data-state", "copied");
    await expect(figure.getByRole("status")).toHaveText("Code copied to clipboard");
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    const code = await figure.locator("pre code").textContent();
    expect(clip.trim()).toBe(code!.trim());
    // Resets after a moment.
    await expect(button).toHaveAttribute("data-state", "idle", { timeout: 5000 });
  });

  test("TOC links jump to their headings", async ({ page }, info) => {
    await gotoReady(page, `/notes/${LONG_NOTE}`);
    const mobile = isMobileProject(info.project.name);
    // Below xl the TOC is an inline <details>; from xl a sticky aside.
    const toc = mobile ? page.locator("details.art-toc-inline") : page.locator("nav[aria-labelledby=toc-title]");
    if (mobile) {
      await expect(page.locator("nav[aria-labelledby=toc-title]")).toBeHidden();
      await toc.locator("summary").click();
      await expect(toc).toHaveAttribute("open", "");
    }
    const links = toc.getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(2);
    for (const i of [2, count - 2]) {
      const link = links.nth(i);
      const id = (await link.getAttribute("href"))!.slice(1);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await waitForScrollSettled(page);
      const top = await page.locator(`[id="${id}"]`).evaluate((el) => el.getBoundingClientRect().top);
      // Lands just below the top (scroll-padding), or the page is at max scroll.
      const atBottom = await page.evaluate(
        () => window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2,
      );
      expect(atBottom || (top >= 0 && top < 160), `#${id} top=${top}`).toBe(true);
    }
    if (!mobile) {
      // Scrollspy marks the current section.
      await expect(page.locator("nav[aria-labelledby=toc-title] a[aria-current=location]")).toHaveCount(1);
    }
  });
});
