import { expect, test, type Page } from "@playwright/test";
import { TECH_TILES } from "@/components/home/capabilities/tech";
import { gotoReady, isMobileProject, site, skills } from "./helpers";

// Home #skills (tiles, mind map at lg+, rail tree below), /experience and /about skills.

test.use({ reducedMotion: "reduce" });

/** Chips shown per group on phones before "+N more" (components/home/capabilities/SkillMap.tsx). */
const PREVIEW = 4;
const ALL_ITEMS = skills.flatMap((g) => g.items);

test.describe("skills content", () => {
  test("groups have descriptions and no label repeats across groups", () => {
    expect(skills).toHaveLength(8);
    expect(ALL_ITEMS).toHaveLength(63);
    for (const g of skills) {
      expect(g.description.trim().length, g.title).toBeGreaterThan(10);
      expect(g.items.length, g.title).toBeGreaterThan(0);
    }
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const g of skills) {
      for (const item of g.items) {
        const key = item.trim().toLowerCase();
        if (seen.has(key)) dupes.push(`"${item}" in ${seen.get(key)} and ${g.title}`);
        else seen.set(key, g.title);
      }
    }
    // Group titles don't double as items either.
    for (const g of skills) if (seen.has(g.title.toLowerCase())) dupes.push(`group title "${g.title}" is also an item`);
    expect(dupes).toEqual([]);
  });

  test("capability tiles are skills labels and fill the grid", () => {
    expect(TECH_TILES).toHaveLength(24);
    const known = new Set(skills.flatMap((g) => [g.title, ...g.items]));
    for (const t of TECH_TILES) expect(known.has(t.label), t.label).toBe(true);
  });
});

/** Trimmed text of every <li> under `root`. */
const liTexts = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));

test.describe("home #skills", () => {
  test("every skill item and group is in the DOM", async ({ page }, info) => {
    await gotoReady(page, "/");
    const section = page.locator("#skills");
    await section.scrollIntoViewIfNeeded();

    // Both representations are rendered; one is display:none per breakpoint.
    const rail = await liTexts(page, "#skills .skl-tree li.skl-chip");
    const srList = await liTexts(page, "#skills .sr-only li");
    expect(rail.sort()).toEqual([...ALL_ITEMS].sort());
    expect(srList.sort()).toEqual([...ALL_ITEMS].sort());

    for (const g of skills) {
      await expect(section.getByText(g.description, { exact: true }).first(), g.title).toBeAttached();
    }

    // Accessible list per group: the rail tree below lg, the sr-only list from lg.
    if (isMobileProject(info.project.name)) {
      await expect(section.locator(".skl-tree")).toBeVisible();
      for (const g of skills) {
        const list = section.getByRole("list", { name: g.title, exact: true });
        await expect(list, g.title).toHaveCount(1);
        await expect(list.locator("li")).toHaveCount(g.items.length);
      }
    } else {
      await expect(section.locator(".skl-tree")).toBeHidden();
      const headings = await section.locator(".sr-only h3").allTextContents();
      expect(headings).toEqual(skills.map((g) => g.title));
      // The mind map draws every group.
      for (const g of skills) await expect(section.getByText(g.title, { exact: true }).first()).toBeAttached();
    }

    // 24 brand tiles, labelled.
    const tiles = section.getByRole("list", { name: "Core technologies" }).locator(":scope > li");
    await expect(tiles).toHaveCount(TECH_TILES.length);
    await expect(tiles.locator("figcaption")).toHaveText(TECH_TILES.map((t) => new RegExp(`^${(t.short ?? t.label).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i")));
  });

  test('"+N more" toggles reveal and hide extra chips at 390', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoReady(page, "/");
    const section = page.locator("#skills");
    await section.scrollIntoViewIfNeeded();

    for (const g of skills) {
      const id = `skl-${g.title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
      const list = section.locator(`ul#${id}`);
      const chips = list.locator("li").filter({ visible: true });
      const extra = g.items.length > PREVIEW + 1 ? g.items.length - PREVIEW : 0;
      const toggle = section.locator(`button[aria-controls="${id}"]`);
      if (!extra) {
        await expect(toggle, g.title).toHaveCount(0);
        await expect(chips).toHaveCount(g.items.length);
        continue;
      }
      await expect(toggle, g.title).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toHaveAccessibleName(`+${extra} more ${g.title} skills`);
      await expect(chips).toHaveCount(PREVIEW);
      await expect(chips).toHaveText(g.items.slice(0, PREVIEW));

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(toggle).toHaveAccessibleName(`Show fewer ${g.title} skills`);
      await expect(chips).toHaveCount(g.items.length);
      await expect(chips).toHaveText(g.items);

      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(chips).toHaveCount(PREVIEW);
    }

    // Keyboard: Enter toggles too.
    const first = section.locator("button[aria-controls]").first();
    await first.focus();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("aria-expanded", "true");
  });

  test("from 768 every chip shows without a toggle", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1000 });
    await gotoReady(page, "/");
    const section = page.locator("#skills");
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator(".skl-tree")).toBeVisible();
    await expect(section.locator("button[aria-controls^='skl-']").filter({ visible: true })).toHaveCount(0);
    await expect(section.locator(".skl-tree li.skl-chip").filter({ visible: true })).toHaveCount(ALL_ITEMS.length);
  });
});

test.describe("skills on interior pages", () => {
  test("/experience lists every group with its description and items", async ({ page }) => {
    await gotoReady(page, "/experience");
    const section = page.locator("#skills");
    for (const g of skills) {
      await expect(section.getByRole("heading", { name: g.title, exact: true })).toBeVisible();
      await expect(section.getByText(g.description, { exact: true })).toBeVisible();
      const list = section.getByRole("list", { name: g.title, exact: true });
      await expect(list.locator("li")).toHaveText(g.items);
    }
  });

  test("/about names the Backend and Firebase skills", async ({ page }) => {
    await gotoReady(page, "/about");
    const text = (await page.locator("main").innerText()).toLowerCase();
    for (const item of skills.find((g) => g.title === "Firebase")!.items) {
      expect(text, item).toContain(item.toLowerCase());
    }
    for (const item of skills.find((g) => g.title === "Backend")!.items) {
      expect(text, item).toContain(item.toLowerCase());
    }
    expect(text).toContain(site.name.toLowerCase());
  });
});
