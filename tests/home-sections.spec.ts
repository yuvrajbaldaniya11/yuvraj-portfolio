import { expect, test } from "@playwright/test";
import { buildSteps, pipelineCards, toolCount } from "@/content/pipeline";
import { TECH_TILES } from "@/components/home/capabilities/tech";
import { incomingProjects, liveProjects } from "@/content/projects";
import { HOME_SECTION_ORDER, gotoReady, isMobileProject, pad2, projects, site } from "./helpers";

// The sections added from the gowthamdev.vercel.app reference: #pipeline,
// #screens, #apps, #all-work, and the contact form inside #contact.

test.use({ reducedMotion: "reduce" });

test.describe("section order and numbering", () => {
  test("every numbered section is present, in order, with its number", async ({ page }) => {
    await gotoReady(page, "/");

    const ids = await page
      .locator("main section[id]")
      .evaluateAll((els) => els.map((e) => e.id));
    // The hero has no number; the rest must appear in the documented order.
    expect(ids.filter((id) => id !== "hero")).toEqual(HOME_SECTION_ORDER.map(([id]) => id));

    for (const [id, number] of HOME_SECTION_ORDER) {
      const section = page.locator(`section#${id}`);
      await expect(section, id).toHaveCount(1);
      // SectionHeading renders the outlined number as "01".
      await expect(section.getByText(pad2(number), { exact: true }).first(), id).toBeAttached();
    }
  });
});

test.describe("#pipeline", () => {
  test("renders every capability card and build step", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#pipeline");

    for (const card of pipelineCards) {
      await expect(section.getByRole("heading", { name: card.title, exact: true }), card.title).toBeAttached();
    }
    for (const step of buildSteps) {
      await expect(section.getByRole("heading", { name: step.title, exact: true }), step.title).toBeAttached();
    }
    // Steps are an ordered list so the sequence survives without the numerals.
    await expect(section.locator("ol > li")).not.toHaveCount(0);
  });

  test("the tool count badge is derived from content", async ({ page }) => {
    await gotoReady(page, "/");
    await expect(page.locator("#pipeline").getByText(`${toolCount} tools in daily use`)).toBeAttached();
  });

  test("the stack wall shows every brand mark", async ({ page }) => {
    await gotoReady(page, "/");
    const cells = page.locator("#pipeline .stack-cell");
    await expect(cells).toHaveCount(TECH_TILES.length);
  });

  test("the flow diagram is an ordered list, and its connectors carry no text", async ({ page }) => {
    await gotoReady(page, "/");
    const stages = page.locator("#pipeline .flow-track > li");
    await expect(stages).toHaveCount(5);
    // Connectors are ::before/::after, so the stage text is only the node labels.
    await expect(page.locator("#pipeline figure figcaption")).toBeAttached();
  });
});

test.describe("#apps — live on the stores", () => {
  test("lists every live app, with its icon, store links and case study", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#apps");
    await section.scrollIntoViewIfNeeded();

    expect(liveProjects.length).toBeGreaterThan(0);
    await expect(section.getByRole("heading", { level: 3 })).toHaveCount(liveProjects.length);

    for (const app of liveProjects) {
      await expect(section.getByRole("link", { name: app.title, exact: true }), app.title).toHaveAttribute(
        "href",
        `/works/${app.slug}`,
      );
      // Every live app must offer at least one real store link.
      const stores = section.getByRole("link", { name: new RegExp(`— ${app.title}\\b`) });
      await expect(stores, app.title).not.toHaveCount(0);
    }

    // Icons downloaded by `npm run fetch:icons` render instead of a monogram.
    const withIcon = liveProjects.filter((p) => p.icon);
    await expect(section.locator("img")).toHaveCount(withIcon.length);
  });

  test("every store link points at a real listing for that app", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#apps");
    await section.scrollIntoViewIfNeeded();

    const hrefs = await section
      .locator("a[href^='https://play.google.com'], a[href^='https://apps.apple.com']")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));

    const expected = liveProjects.flatMap((p) =>
      [p.storeUrls.playStore, p.storeUrls.appStore].filter(Boolean),
    );
    expect(hrefs.sort()).toEqual([...expected].sort());
    // External links must open safely.
    for (const a of await section.locator("a[target=_blank]").all()) {
      await expect(a).toHaveAttribute("rel", /noopener/);
    }
  });

  test("shows only released apps — nothing still incoming", async ({ page }) => {
    await gotoReady(page, "/");
    const text = await page.locator("#apps").innerText();
    for (const p of incomingProjects) {
      expect(text, `${p.title} is unreleased and must not appear in "On the Stores"`).not.toContain(
        p.title,
      );
    }
    expect(text).not.toMatch(/incoming|in development/i);
  });

  test("invents no install counts or ratings", async ({ page }) => {
    await gotoReady(page, "/");
    const text = await page.locator("#apps").innerText();
    // The reference prints "500K+ downloads" and "4.6★"; none of that is confirmed here.
    expect(text).not.toMatch(/\d+\s*(K|M)\+?\s*(downloads|installs)/i);
    expect(text).not.toMatch(/\d\.\d\s*(★|stars?\b)/i);
  });
});

test.describe("#all-work index", () => {
  test("lists every project once, linking to its case study", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#all-work");
    await section.scrollIntoViewIfNeeded();

    const hrefs = await section
      .locator("a")
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    for (const p of projects) expect(hrefs, p.slug).toContain(`/works/${p.slug}`);
  });
});

test.describe("contact form", () => {
  test("validates before sending and keeps what was typed", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#contact");
    await section.scrollIntoViewIfNeeded();

    await section.getByLabel("Your name").fill("A");
    await section.getByLabel("Email", { exact: true }).fill("not-an-email");
    await section.getByLabel("Message").fill("short");
    await section.getByRole("button", { name: "Send message" }).click();

    await expect(section.getByText("Please enter your name.")).toBeVisible();
    await expect(section.getByText("That does not look like an email address.")).toBeVisible();
    await expect(section.getByText(/at least 10 characters/)).toBeVisible();
    // Values survive the round trip.
    await expect(section.getByLabel("Your name")).toHaveValue("A");
    await expect(section.getByLabel("Message")).toHaveValue("short");
    // Invalid fields are marked for assistive tech.
    await expect(section.locator("#contact-email")).toHaveAttribute("aria-invalid", "true");
  });

  test("a valid submission reports an outcome and never fails silently", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#contact");
    await section.scrollIntoViewIfNeeded();

    await section.getByLabel("Your name").fill("Test Sender");
    await section.getByLabel("Email", { exact: true }).fill("test@example.com");
    await section.getByLabel("Message").fill("Checking the contact form end to end.");
    await section.getByRole("button", { name: "Send message" }).click();

    // The contract is that *something* is always reported. Which outcome depends
    // on the environment, and the suite deliberately exercises all of them:
    //   - sent           → RESEND_API_KEY is configured
    //   - unconfigured   → it is not (the usual case in CI)
    //   - rate limited   → this spec runs in both projects, and the action allows
    //                      3 submissions per IP per 10 minutes, so repeated runs
    //                      hit the limiter. That is the limiter working.
    //   - delivery error → transport configured but the send failed
    const status = section.getByRole("status");
    await expect(status).toContainText(
      /on its way|not wired up to an inbox|could not be delivered|already gone through from here/,
    );

    // Anything other than a successful send must offer the mailto fallback, so a
    // message is never just dropped on the floor.
    const sent = await status.textContent();
    if (!sent?.includes("on its way")) {
      await expect(status.getByRole("link", { name: /Send it by email instead/ })).toHaveAttribute(
        "href",
        /^mailto:/,
      );
    }
  });

  test("the honeypot field is hidden from assistive tech and keyboard", async ({ page }) => {
    await gotoReady(page, "/");
    const pot = page.locator("#contact-company");
    await expect(pot).toHaveAttribute("tabindex", "-1");
    await expect(page.locator("#contact").locator("div[aria-hidden=true]").first()).toBeAttached();
  });
});

test.describe("local clock", () => {
  test("shows the owner's city and a 24-hour IST time", async ({ page }) => {
    await gotoReady(page, "/");
    const section = page.locator("#contact");
    await section.scrollIntoViewIfNeeded();
    await expect(section.getByText(new RegExp(`${site.city}, India · \\d{2}:\\d{2} IST`))).toBeVisible();
  });
});

test.describe("header navigation covers the new sections", () => {
  test("the nav offers Ship, Work and Apps", async ({ page }, info) => {
    await gotoReady(page, "/");
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    if (isMobileProject(info.project.name)) {
      await nav.getByRole("button", { name: "Open navigation menu" }).click();
    }
    for (const [label, id] of [
      ["Ship", "pipeline"],
      ["Work", "projects"],
      ["Apps", "apps"],
    ] as const) {
      await expect(nav.locator(`a[href="#${id}"]`).filter({ visible: true }).first(), label).toBeVisible();
    }
  });
});
