# QA Report

Final QA pass on the production build, 2026-10-26, re-checked 2026-10-27. The reference is https://mhabir.dev/. The reference audit is in `reference-audit/`.

## Summary

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | exit 0, no output |
| Types | `npm run typecheck` (`tsc --noEmit`) | exit 0, no output |
| Build | `npm run build` | exit 0. 31 static pages, `/works/[slug]` partially prerendered, plus Proxy |
| E2E | `npm run test:e2e` (Playwright, Chrome, desktop + Pixel 7) | 238 passed, 0 failed, 2 skipped (mobile-menu tests skipped on desktop) |
| Route status | `curl` against `next start` | `/`, `/about`, `/experience`, `/works`, `/contact`, all 16 `/works/<slug>`, `/sitemap.xml`, `/robots.txt`, `/opengraph-image`, resume PDF → 200. `/works/nope`, `/nope` → 404 |

### Lighthouse (production build, `next start`)

| Page | Device | Perf | A11y | Best Practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | Desktop | 100 | 100 | 100 | 100 | 0.7 s | 0 ms | 0 |
| `/` | Mobile (3 runs) | 89 | 100 | 100 | 100 | 3.7 s | 70–80 ms | 0.014 |
| `/works/task-manager` | Desktop | 100 | 100 | 100 | 100 | 0.6 s | 0 ms | 0 |
| `/works/task-manager` | Mobile (3 runs) | 92–95 | 100 | 100 | 100 | 3.0–3.3 s | 30–100 ms | 0 |

Before the fixes, home mobile scored 82 with CLS 0.153.

## Update 2026-10-27: Capabilities and Engineering Notes

| Check | Result |
|---|---|
| `npm run lint` / `npm run typecheck` | exit 0 |
| `npm run check:notes` | 24/24 articles pass, 0 errors, 0 warnings. Prose is 1,062–1,321 words per article; reading time is 6–12 min |
| `npm run build` | exit 0. `/notes` is static; `/notes/[slug]` is prerendered for all 24 slugs |
| `npm run test:e2e` | **512 passed, 0 failed, 2 skipped**, in 12.5 min |
| `curl` against `next start` | `/notes`, a filtered `/notes`, and all 24 `/notes/<slug>` return 200. `/notes/nope` returns 404. The sitemap lists 24 notes |

New spec files:
- `notes.spec.ts`:
  - every article route and its h1;
  - the 404;
  - the category filter, including the URL, reload and keyboard use;
  - prev/next, related links and the breadcrumb;
  - the TOC and its anchors;
  - code highlighting and the copy button;
  - per-article SEO: canonical, `og:type` article, TechArticle and BreadcrumbList JSON-LD, and no `datePublished`.
- `capabilities.spec.ts`:
  - 7 groups and 58 items;
  - no duplicate labels;
  - every item is in the DOM;
  - the "+N more" toggles below 768;
  - the Firebase stat is derived from content.

The responsive, accessibility (axe in dark and light) and navigation specs now also cover `/notes` and every article.

App bugs found and fixed in this pass:
- **Note card focus on touch screens.** Keyboard focus on a note card was not visible on touch screens. It now shows a focus outline.
- **Home carousel at 320.** The cover label overlapped its glyph, and the card footer wrapped badly.
- **Footer.** It now links to Notes.

Visual regression against the earlier screenshots found no unintended change in the untouched home sections. The one content change is the Firebase stat, from 06 to 07, because Crashlytics was added with code evidence. Accent × theme axe runs found 0 contrast violations.

Screenshots: `final-screenshots/capabilities-{1440,1024,390,1440-light}.png`, `notes-index-{1440,390}.png`, `notes-article-{1440,390,1440-light}.png`, `home-notes-1440.png`.

## How QA was run

1. **Audit.** Six read-only auditors covered content truth, accessibility, responsive layout, motion fidelity, performance/SEO and functional behaviour. They reported 64 findings.
2. **Verify.** A separate skeptic checked each finding against the code and the running site. 56 were confirmed and 8 refuted.
3. **Fix.** Three fixers worked on separate file areas (home, interior, global). Each fix was checked in Playwright on the dev server.
4. **Test.** A Playwright suite was written and run against a production build until it passed. It found 4 more app bugs, which were fixed.
5. **Final.** Lint, types, build, the E2E suite, Lighthouse, final screenshots and reference side-by-sides.

The test suite lives in `tests/`:

| File | What it checks |
|---|---|
| `navigation.spec.ts` | Every route, 404s, nav, scrollspy, hash links, modal ↔ case study, and no console errors |
| `interactions.spec.ts` | Theme and accent persistence, palette, mobile menu, modal focus trap and arrows, Guess the App quiz, scramble, pause switch, `rel=noopener` |
| `responsive.spec.ts` | 21 routes × 8 widths (320–1920) with no horizontal overflow and no content clipped at the viewport edge |
| `accessibility.spec.ts` | axe (WCAG 2 A/AA plus best practice) on 21 routes in dark and light, reduced motion, skip link, visible focus |
| `content.spec.ts` | Owner content and stats, no `href="#"`, no `tel:`, no street address or phone (including inside the resume PDF), GitHub URL |

## Confirmed findings and status

Status: ✅ fixed and verified, ◐ partly fixed, ✗ open, — refuted (no change needed).

### Content truth
| ID | Finding | Status |
|---|---|---|
| CT-01 | The public resume PDF showed the street address and phone | ✅ Redacted copy published (contact lines now "Surat, Gujarat, India" + email; tags, bookmarks and metadata cleaned). The original is untouched in `~/Downloads`. |
| CT-02 | Scaniz claimed Skia rendering | ✅ Now "qrcode and bwip-js" (from the app source) |
| CT-03 | Task Manager "tabs and stacks" | ✅ Now "native stacks" |
| CT-04 | Firebase stat said 6, but highlights named 7 services | ✅ Crashlytics removed from highlights. The stat is computed from the skills Firebase group. |
| CT-05 | Copy beyond the resume | ✅ Notes trimmed; "Third-party integrations"; "web apps" only for Avatari |
| CT-06 | Modal meta said "CLIENT" twice | ✅ |
| CT-07 | "More details coming soon." on every case study | ✅ Hidden where only screenshots are missing |
| CT-10 / HYG-01 | create-next-app SVGs served publicly | ✅ Deleted |
| CT-12 | The linked Taskmanager-backend repo has a committed `.env` | ◐ Backend link hidden. **Owner must rotate the secrets and purge the file** (see CONTENT_TODO). |
| CT-08, CT-09, CT-11 | Footer credit, brain icon, hard-coded 16 | — refuted |

### Accessibility
| ID | Finding | Status |
|---|---|---|
| A11Y-01 | Fixed header hid focus on Shift+Tab | ✅ `scroll-padding-top: 5rem` |
| A11Y-02 | Memory game moved focus when the deck shuffled | ✅ Cards keyed by position |
| A11Y-03 | In-page links scrolled but didn't move focus | ✅ `scrollToSection` focuses the section |
| A11Y-04 / LH-01 | Inline links told apart by colour only | ✅ Underlined at rest |
| A11Y-05 | Mobile menu stayed open after focus left | ✅ |
| A11Y-06 | Palette sheet had no dialog semantics | ✅ `role=dialog`, focus kept inside, Escape returns focus |
| A11Y-07 | Touch targets under 44px | ✅ 44px on header, menu, swatches, footer, breadcrumb, card and game buttons |
| A11Y-08 | Reduced motion clipped the core-stack strip | ✅ Wraps into rows |
| A11Y-09 | Looping animations had no pause control | ✅ "Pause animations" switch in the header (saved in `yb-motion`); the name glint now plays twice and stops |
| A11Y-10 | Duplicate landmark name | ✅ |
| A11Y-11 | Amber hover contrast 4.37:1 | ✅ 5.82:1 |
| (tests) | Light-mode section numbers at 2.25:1 | ✅ about 3.7:1 |

### Responsive
| ID | Finding | Status |
|---|---|---|
| RSP-01 | Capability tile labels cut at 320 | ✅ |
| RSP-02 | Note cover label hit the big number | ✅ |
| RSP-03 | Back-to-top covered footer links | ✅ |
| RSP-04 | Email broke mid-domain at 320 | ✅ |
| RSP-05 | Short work cards beside tall ones leave a gap above tags/buttons | ✗ Open (cosmetic) |
| RSP-06 | /works cramped at 768 | ✅ One column until 900px (home Selected Work too) |
| RSP-07 | Hero eyebrow/tagline wrapped badly | ✅ Word-by-word wrap, no orphan "·"; `text-wrap: pretty` |
| RSP-08 | Rail-tree branches past the viewport during slide-in | ✅ |
| RSP-09 / K4 | White ping rings invisible in light mode | ✅ Accent-coloured in light mode |
| RSP-10 | Mind-map edges crossed item text | ✅ Second-column edges routed through the gutter |
| RSP-11 | `content-visibility` placeholder heights far off on mobile | ✅ Measured per section and breakpoint |
| (tests) | Header controls overflowed at 1024–1100px | ✅ Header GitHub/email icons hidden between 1024 and 1279px (still in contact section and footer) |
| K3 | Capabilities tree overflow at 320–390 | ✅ Not reproducible after fixes; chips guarded with `min-w-0` |

### Motion
| ID | Finding | Status |
|---|---|---|
| MOT-01 | Name glint jumped instead of travelling | ✅ |
| MOT-02 | "Say Hello" rings clipped (a reference defect) | ✅ Not copied |
| MOT-03 | Mind-map dots floated over undrawn edges on re-entry | ✅ |
| MOT-04 | Note thumbnail zoom (not on the reference) | ✅ Removed |
| MOT-05 | Stats count-up only ran once | ✅ Replays with the reveal, as on the reference |
| MOT-06 | Core-stack icon micro-loops missing | ✅ Ported with the `circuit-*` keyframes |
| MOT-08 / K1 | "View my work" target | ✅ Links to `/works` (master prompt) |
| MOT-07 | Scroll jank on throttled phones | — refuted |

### Functional
| ID | Finding | Status |
|---|---|---|
| FUNC-01 | Case studies opened at the bottom | ✅ Global smooth scroll removed |
| FUNC-02 | `/#section` deep links landed short | ✅ `HashLanding` corrects until the section lands |
| FUNC-03 | Back animated from the top | ✅ |
| FUNC-04 | "New best" banner on a tie | ✅ |
| FUNC-06 | Header broken without JS | ✅ Background set; `<noscript>` section links below lg |
| FUNC-07 | "Preloaded but not used" CSS warnings on interior pages | ✅ One stylesheet per route; Home links prefetch on intent |
| (tests) | Footer `/#contact` landed under the header | ✅ |
| FUNC-05 | Notes counter never reaches 04/04 | — refuted (the reference behaves the same) |

### Performance and SEO
| ID | Finding | Status |
|---|---|---|
| PERF-01 | Mobile CLS 0.15 from the rotating tagline | ✅ 0.014 |
| PERF-02 | Mobile LCP 3.8–4.1 s (simulated), mostly render delay from JS | ◐ 3.7 s, Perf 89. See open items. |
| PERF-03 | Full motion library on every route | ✅ `LazyMotion` + `m` |
| PERF-04 | SVG path data sent twice (HTML and JS) | ✅ Name, tiles and rail tree are server components |
| PERF-05 | Cursor rAF loop ran forever | ✅ Idle at 0 rAF/s |
| PERF-06 | Hero kept 18–40% of the main thread busy | ◐ Glint finite, scramble writes the DOM directly; the device-glyph SVG loop still runs while the hero is on screen |
| PERF-07 | Three tiny render-blocking stylesheets | ✅ One stylesheet |
| SEO-01 | Meta descriptions too long | ✅ ≤155 characters |
| SEO-02 | /works had no BreadcrumbList | ✅ |
| SEO-03 | Unversioned interior OG image URLs | ✅ `?v=2` + `image:type` |
| PERF-08 | Legacy polyfills | — refuted (framework chunk) |

## Open items

1. **Mobile LCP (PERF-02).** Lighthouse mobile simulates LCP at 3.7 s on the hero description. 87% of it is render delay. With JS blocked the same page simulates 2.7 s and Perf 96, so the remaining cost is hydrating the home page's interactive sections. Experiments tried and rejected: `experimental.inlineCss` (Perf 85–86, worse) and blocking fonts (no gain). Next step if needed: defer hydration of below-the-fold sections (memory game, mind map, notes carousel). Desktop is 100.
2. **Device-glyph loop (PERF-06).** The hero SVG animation runs continuously while the hero is visible. It stops off-screen, under reduced motion and with the Pause switch.
3. **Work card gaps (RSP-05).** On the home grid, a short card next to a tall one shows empty space above its tags and buttons. Cosmetic.
4. **Font preload warning on `/nope`.** Chrome warns that one preloaded font is unused on the 404 page. Harmless.
5. **Hero ping ring at 390.** In the 390 screenshot the outer ring of "View my work" runs past the left page edge at its largest frame. The reference uses the same ring size; not treated as a bug.

## Screenshots

`final-screenshots/` (production build, dark mode unless noted):

| File | View |
|---|---|
| `home-desktop-1440-fold.png` / `-full.png` | Desktop 1440 |
| `home-desktop-1440-light-fold.png` | Desktop 1440, light mode |
| `home-tablet-768-full.png` | Tablet 768 |
| `home-mobile-390-fold.png` / `-full.png` | Mobile 390 |
| `home-compare-1440.png`, `home-compare-390.png` | Ours next to mhabir.dev |

Section-level comparisons and before/after images are in `visual-comparison/` (`HOME.md`, `INTERIOR.md`).

## Differences from the reference

**Content (owner data, by design):** name, role, taglines, description, stats, experience, 16 projects, skills, notes; GitHub and email only (no LinkedIn or Medium); "YB" monogram instead of a portrait; phone/circuit glyph instead of the brain artwork; typographic project covers instead of screenshots.

**Deliberate:**
- Header pill reads "GET IN TOUCH", not "OPEN TO WORK" (owner instruction).
- "View my work" links to `/works` (master prompt), not an in-page scroll.
- The reference's "Writing" section is "Notes" here. The home carousel shows 8 featured Engineering Notes and links to `/notes` (24 articles, a category filter) and `/notes/<slug>` article pages.
- "Beyond Code" is omitted (no owner interests supplied).
- The Background section's right column is "Career", not "Research".
- Interior pages have no header or footer, matching the reference, and use a breadcrumb.
- Section numbers stay outline-only, matching what the reference shows.
- The mind map shows from 1024px; a rail tree is used below.
- Reduced motion is honoured everywhere, and a "Pause animations" switch is added (the reference has neither).
- Reference defects not copied: progress-bar start state, clipped "Say Hello" rings, cursor on touch, theme flash before paint, scroll not restored on Back.
- Accessibility additions: focus moves to sections, focus traps in the modal and palette sheet, 44px touch targets, underlined prose links.
- The name glint plays twice and stops instead of looping.
- Header GitHub/email icons are hidden between 1024 and 1279px to make room for the Pause switch.
- No global smooth scroll (it broke case-study navigation); section links still scroll smoothly.

**Unresolved:** the open items above.

Every interaction's port status is in `reference-audit/INTERACTION_INVENTORY.md`: 83 implemented as observed, 51 implemented with a stated deviation, 9 deliberately omitted, and 29 reference defects or absent effects correctly not added.

---

## Update 2026-11-24: gowthamdev.vercel.app section pass

Home rebuilt to that reference's section architecture, plus four new sections and the contact form. Numbering now runs
01–11 top to bottom (`docs/COMPONENTS.md` has the checklist for changing it).

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | exit 0, no output |
| Types | `npm run typecheck` | exit 0, no output |
| Build | `npm run build` | exit 0. 58 static pages (was 31+24), including the new `/privacy` |
| E2E | `npx playwright test` | **558 passed, 0 failed, 2 skipped**, in 9.4 min (Chrome, desktop 1440 + Pixel 7 390). Was 512 before this pass |
| Notes | `npm run check:notes` | 24/24 articles pass, 0 errors, 0 warnings |
| Route status | `curl` against `next start` | `/`, `/about`, `/experience`, `/contact`, `/works`, `/notes`, `/privacy` → 200; `/nope` → 404 |

**Next.js security advisory.** Both `next build` and the Playwright `webServer` build stop once with
`SecurityFatalError: Your version of Next.js is affected by a known security vulnerability`, then succeed on retry. It
fires roughly every other invocation, so the e2e run needs the server started by hand first (Playwright's
`reuseExistingServer` then skips its own build):

```
NEXT_DIST_DIR=.next-e2e npm run build          # retry if it stops on the advisory
NEXT_DIST_DIR=.next-e2e npm run start -- -p 3300 &
npx playwright test
```

The advisory is unresolved — `next upgrade --agent=security` has not been run.

### Bugs found and fixed in this pass

Four accessibility defects, all found by the axe run on the rebuilt home page:

1. **Active header nav pill was invisible for a frame (real bug, not just a test failure).** `.nav-pill-on` sets the
   label to near-black `--primary-foreground`, but the accent background behind it was drawn *only* by the Motion
   `layoutId` indicator span. Before that span is positioned — on mount, and during the spring between pills — the label
   had no background, so it rendered near-black on a near-black bar. The accent fill is now painted on `.nav-pill-on`
   itself as well (the indicator sits on top in the same color, so nothing changed visually). The longer page surfaced
   this because the scrollspy now has Contact active when axe scans.
2. **Selected phone-showcase tab number below 4.5:1.** `.screen-tab-num` dimmed the accent numeral to `opacity: .75`
   over the selected tab's accent-tinted background. The opacity is gone; the mono face and smaller size carry the
   de-emphasis.
3. **`.ghost-num` at `text-sm` fails AA in light mode.** That utility's `opacity: .9` blends the light-mode accent
   (`#077e58`) toward the page to roughly 4.2:1 — fine for the large-text 3:1 threshold it was built for (`text-2xl` in
   `BuildSteps`, the `opacity-[.07]` card watermarks), not for small text. The `#all-work` row numbers now use the
   AA-tuned `text-accent` token at full opacity. The other `.ghost-num` call sites were audited and are all large or
   decorative.
4. **Low-opacity muted text in the new sections.** `text-muted-foreground/70` on the "Store listing not linked yet"
   line and in the contact form, and `/50` on the `#all-work` year dash, all failed or were marginal in light mode.
   Raised to full opacity (the dash is now `aria-hidden`).

### Found by running the app and looking at it (2026-11-24)

The suite was green but three defects only show up on screen. Caught by screenshotting the dev server:

5. **Phone-poster title clipped by the bezel.** `PhonePoster` capped the title at `min(15cqw, 2.1rem)`, which is sized
   for the whole string, not the longest word. "UnifiedClubs" is one unbreakable 12-character word, so it ran out past
   the phone screen's `overflow-hidden` edge and rendered as "UNIFIEDCLU…". Now scaled to the longest word, the same
   way `ProjectCover` already did it. Verified the title's right edge sits inside the screen's.
6. **"Client · Avatari Infotech · Client".** The `#screens` eyebrow was `${category} · ${context}`, but UnifiedClubs is
   category "Client" inside context "Avatari Infotech · Client", so the word appeared twice. The category is now only
   prefixed when `context` does not already contain it.
7. **Uneven app marks.** `monogram()` took the initial of each word, so single-word titles got one letter ("U" for
   UnifiedClubs) next to two-letter marks ("SI" for Spill It), which read as broken in the 3-column grid. Single-word
   titles now use their first two letters ("UN", "DO", "MO").

Also, two repo-hygiene fixes prompted by the upgrade worktree living at `.claude/worktrees/`:

- **eslint linted the repo twice.** The worktree is a full copy of the project inside the project, so `npm run lint`
  jumped to 710 errors / 14,572 warnings, all from that copy. `.claude/**` is now in `globalIgnores`.
- **`.claude/` was untracked and not ignored**, so a `git add .` would have committed a duplicate of the whole repo.
  `/.claude/worktrees/` is now in `.gitignore` — scoped so a committed `.claude/settings.json` or skill still works.

Re-verified after these: `home-sections`, `accessibility` (every route, dark and light) and `responsive` (every width)
— **354 passed, 0 failed**.

Three test defects, no product bug behind them:

- `tests/interactions.spec.ts` hard-coded the removed "Skills" nav item. It now reads `NAV_ITEMS`, so renaming a section
  cannot silently rot it.
- `tests/notes.spec.ts` "reading time ... matches its card" failed once under parallel load with a strict-mode
  violation (two `min read` nodes). A client navigation keeps the previous article mounted but hidden via React
  Activity — the hazard `tests/helpers.ts` already documents for `h1`. Pre-existing, unrelated to this pass, now
  `.first()`-scoped. Verified with `--repeat-each=3`.
- The new "a valid submission reports an outcome" test asserted too narrow a set of outcomes. The contact action allows
  3 submissions per IP per 10 minutes, and this spec runs in both projects, so a repeated suite run legitimately hits
  the limiter. The limiter was working; the assertion now covers all four outcomes (sent / unconfigured / rate limited /
  delivery error) and additionally requires the mailto fallback whenever the message was not sent.

### New coverage: `tests/home-sections.spec.ts`

- section order and `SectionHeading` numbers match `HOME_SECTION_ORDER`;
- `#pipeline`: all six capability cards, all six build steps, the five flow stages, the derived tool-count badge, every stack-wall mark;
- `#screens`: the ARIA tabs pattern (selection, panel visibility, arrow keys, Home/End) and the case-study link;
- `#apps`: one tile per company-portfolio app, each linking to its case study; the unlinked-store message; **and an
  assertion that no install count or star rating ever renders there** (the reference prints both; neither is confirmed here);
- `#all-work`: every project linked once;
- contact form: validation errors with `aria-invalid`, values preserved across a failed submit, an outcome always
  reported (never a silent failure), and the off-screen honeypot;
- the IST clock;
- the header nav exposes Ship / Work / Apps.

`tests/content.spec.ts` `REFERENCE_STRINGS` now also blocks the gowthamdev owner's name, employers, products and app
names from every route, so the design can be borrowed but the identity cannot leak in.


---

## Update 2026-11-26: app tracker import

The owner supplied their full app tracker. 7 live apps gained real store links,
icons, publishers and launch years; 8 new apps were added; and six apps the site
had described as shipped were corrected to not-yet-released. `content/projects.ts`
went from 16 to 25 projects. Details in `docs/CONTENT_TODO.md`.

| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | exit 0 |
| Types | `npm run typecheck` | exit 0 |
| Build | `npm run build` | exit 0 |
| E2E | `npx playwright test` | **614 passed, 0 failed, 2 skipped**, 13.5 min (was 558) |
| Store links | `curl` each URL | all 10 → 200 |
| Icons | `npm run fetch:icons` | 7 downloaded, 0 failed; every file verified 512×512 square |
| Sitemap | `curl /sitemap.xml` | 56 entries = 7 static + 25 case studies + 24 notes |

### The correction that mattered

The tracker listed **DocScanner, MoneyTracker, WorldClock, Auto Clicker,
Password Manager and Photo & Video Resizer** as *Development*. The site had them
as part of a released portfolio ("15 products I build, release and maintain").
That was wrong and is now fixed at the data layer: `storeStatus: "development"`,
copy reworded, and they are excluded from the "On the Stores" shelf. A new test
asserts no in-development app can ever appear in that section.

### Verification added

- `#apps` shows only `liveProjects`, each with a confirmed store URL;
- every rendered store href must equal a URL from `content/projects.ts` — no typo
  can ship a link to the wrong listing;
- every `target=_blank` store link must carry `rel="noopener"`;
- no in-development app may appear in "On the Stores";
- the install-count / star-rating guard still holds.

### Data integrity

`site.stats` no longer hard-codes any count: "Apps live on the stores" and
"Apps & projects" are computed from `content/projects.ts`, so the strip cannot
drift from the content again. The "Companies" stat was replaced by the live-app
count, which is a stronger and now independently verifiable number.


---

## Update 2026-11-26 (later): section removed, full-width layout

Two owner-requested changes.

**1. "At Phone Size" (`#screens`) removed.** `PhoneScreens`, `PhoneFrame`,
`PhonePoster`, `PhoneShowcase` and `screens.css` were deleted, along with the
stylesheet import, the `#screens` `--cis` placeholders and the section's spec
block. Sections renumbered **01–10**; `HOME_SECTION_ORDER` in `tests/helpers.ts`
updated to match, and the order test asserts it.

The `screenshots` field on each project stays — the case-study pages still use
it. A copy of the deleted components is in this session's scratchpad only;
**nothing is committed, so the deletion is not recoverable from git.**

**2. `container-page` is now full width.** The `max-width: var(--container-6xl)`
and `margin-inline: auto` were dropped, so the header, footer and every home
section span the viewport instead of sitting in a centred 1382px column (72rem
at the 120% root size). Measured after the change: `main` is 1920px wide at a
1920px viewport, 1440 at 1440, left offset 0.

The `px-5 / md:px-8` gutters were deliberately kept. Without them text and cards
would touch the physical screen edge, sit under phone rounded corners, and trip
the `no horizontal overflow` checks in `tests/responsive.spec.ts`.

`DocLayout` keeps its `max-w-4xl` reading column: interior pages are prose, and
body copy set to 1920px line length is unreadable. Say so if that should change
too.

| Check | Result |
|---|---|
| Lint / types / build | exit 0 |
| E2E | **608 passed, 0 failed, 2 skipped**, 17.8 min (614 before; the 6 `#screens` tests went with the section) |
| Responsive | `no horizontal overflow` passes at 320 / 375 / 390 / 768 / 1024 / 1280 / 1440 / 1920 on every route — the full-width container introduces no overflow |
| axe | clean on every route in both themes |

Note: a Turbopack dev server does not pick up an `@utility` edit on HMR — the
first measurement still showed the old 1382px column. The dev server has to be
restarted for container changes.


---

## Update 2026-11-26 (final): four owner changes + a 26th app

| Change | Result |
|---|---|
| `#screens` ("At Phone Size") removed | Components deleted; sections renumbered **01–10** |
| Side space removed | `container-page` full width; `NameMarquee`, `CapabilityMarquee` and `Stats` edge-to-edge via `bleed-x` |
| Marquee ends faded | `marquee-fade` mask, `clamp(1.5rem, 6vw, 6rem)` each side, dropped on `:focus-within` |
| `development` → `incoming` | Status renamed everywhere; the word "development" no longer appears in visitor-facing copy |
| Selected Work | 8 cards + `View more (18)` / `Show less` via `WorkGrid initialCount` |
| Candlestick & Virtual Trading added | 26 projects, 8 live; name read from the listing, icon downloaded, link 200 |

**E2E: 616 passed, 0 failed, 2 skipped** (15.6 min).

### The one failure, and why it was not a layout bug

`no horizontal overflow on /` timed out at 60s on mobile-chrome. Before touching
anything, the same overflow report was run manually at all eight widths:

```
  320  scroll=0  cut=0  nodes=3550
  375  scroll=0  cut=0  nodes=3550
  ...
 1920  scroll=0  cut=0  nodes=3550
```

Zero overflow everywhere — the full-bleed strips introduce none. The test loads
the home page eight times and scans every element each time; at ~3,550 nodes
that is comfortable alone (~2s/width) but not under four parallel workers. Fixed
with `test.slow()` scoped to `/` only, not by weakening the assertion.

### Placeholder heights re-measured

`--cis` values in `app/globals.css` were re-measured at 320/360/768/900/1024/1440
after the section removal and the Selected Work collapse (`#projects` is far
shorter at 8 cards, `#apps` shorter at one row of live apps, `#all-work` taller
at 26 rows), with a `min-width: 1280px` band for the widths that differ there.


---

## Update 2026-11-26 (final): freelance + personal projects

Three projects added: **Evergreen Basket** (freelance client, live on Google Play
and evergreenbasket.com), **Taali · તાળી** (personal, Gujarati music streaming)
and **This Portfolio**. `content/projects.ts` is now 29 projects, 9 live.

| Check | Result |
|---|---|
| Lint / types / build | exit 0 |
| E2E (full) | **634 passed, 0 failed, 2 skipped**, 12.2 min |
| E2E (re-run after the shelf-subtitle fix) | **106 passed, 0 failed** |
| Links | Play `com.evergreenbasket` 200, evergreenbasket.com 200 |
| Icon | `evergreen-basket.jpg` verified 512×512 |

### Type changes

`ProjectCategory` gained `"Website"`; `context` gained `"Freelance · Client"`.
`AllWork` now treats a project with a `liveUrl` but no store listing as LIVE, so
a web project is not shown as "—" when it is in fact live.

### Bug caught by looking at the rendered section

The `#apps` subtitle read *"9 apps released and maintained at Avatari Infotech"*,
but one of those nine is freelance client work, not company work. The subtitle is
now derived from the data — *"9 apps live on Google Play and the App Store — 8
built at Avatari Infotech and 1 delivered freelance — 3 of them on both stores"* —
so it cannot drift as the mix changes.

### Claims deliberately NOT made

- **No Play Store rating or install count** for Evergreen Basket. The owner
  reported a five-star *client* review; that is recorded in the project's `role`
  and highlights, worded so it cannot be read as a store rating, and the existing
  guard test still forbids rating/install strings in `#apps`.
- **The GroceryHub stack was read off the supplied product page**, not inferred:
  React Native apps, CodeIgniter 4 + Tailwind panels, PHP 8.x, Firebase, Google
  Maps, payment gateways. How much was customised is unknown and is flagged.
- **Taali's live link is sign-in gated** (`307` → "Sign in · Taali"). The link is
  kept because the owner supplied it, and the problem is flagged in
  `docs/CONTENT_TODO.md`.
