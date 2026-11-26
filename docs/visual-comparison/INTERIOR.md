# Interior pages: visual comparison with mhabir.dev

Date: 2026-10-26. Chrome via Playwright at 1440x900, 768x1024 and 390x844, compared against the live reference. Computed styles were read from both sites with the same script.

| Ours | Reference |
|---|---|
| /about | /about/ |
| /experience | /research/ |
| /works (+ Details modal) | /works/ |
| /works/task-manager, /works/unifiedclubs | /projects/search-microservice/ |
| /contact | Doc template (/about/) |
| /nope (404) | /nope/ |

Montages in this folder:
- **1440:** `interior-about-1440.png`, `interior-experience-1440.png`, `interior-casestudy-1440.png`, `interior-works-1440.png`, `interior-contact-404-1440.png`
- **390:** `interior-390-a.png` (About, Experience), `interior-390-b.png` (case studies, Contact, 404), `interior-works-390.png`
- **768:** `interior-768.png`
- **Modal:** `interior-modal-1440.png`, `interior-modal-390.png`

The Next.js dev indicator ("N", bottom-left) only appears in dev.

## Already matching (measured identical at 1440)
- **Doc container:** max-w 1075.2, padding 115.2/38.4, content at x=220.8, width 998.4.
- **Breadcrumb:** mono 15.36/23.04, ls .307, #A4A498, margin-bottom 48, y=115.2.
- **Eyebrow:** mono accent, margin-bottom 19.2, y=186.2.
- **h1 (display-lg):** 64.8/64.8, 800, stretch 108%, ls −1.62, y=228.4. The About h1 is 16ch (701.5) and the case-study h1 is 22ch (964.6).
- **Ruled sections:** border-top #2C2C26, margin-top 76.8 (57.6 for later case-study sections), padding-top 48.
- **Section h2:** 28.8/38.4, 800. Body text is 19.2/31.2 in muted.
- **Timeline entries:** 2px primary/50 rule, 24px padding, h3 21.6/33.6, mono meta margin-top 4.8, entries spaced 33.6.
- **Paper-style cards (/experience):** bg-card, 1px border, square corners, padding 38.4, card margin-top 33.6, h3 28.8/38.4 at weight 700, meta → h3 gap 14.4.
- **Tech chips:** 14.98px mono, padding 3.84/10.56, radius 7.2, height 32.1, glow text-shadow, hover glow.
- **/works:**
  - Container 1382.4 with padding-top 134.4.
  - BACK TO HOME link: mono, gap 9.6, margin-bottom 38.4, .15s colour transition.
  - h1 at y=195.8, lede 19.2/28.8 with margin-top 14.4 and max-width 704.
  - Grid margin-top 57.6, gap 19.2, two columns of 643.2.
  - Cards: padding 43.2, square corners, ghost number, P·NN label, title 24/33.6 at 800 with stretch 106%.
  - Pills: 16.8px at weight 600, padding 12/24, 50px tall.
- **Details modal:**
  - Overlay is background/80 with a 4px blur at z-90. The box is 806 wide (358 on mobile), bg-card, square corners, padding 43.2 (28 on mobile).
  - Contents: ghost number, "P·02 / 16" label, round prev/next buttons and the counter.
  - Slide animation is ±60px over .3s with the expo-out ease. The t80 and t120 frames match the reference shots.
- **404:** centred card 538 wide with 14.4 radius, red alert icon, h1 28.8 and three accent links. It returns HTTP 404 with noindex.
- **Shell:**
  - The 2px spring progress bar, the dot+ring cursor (fine pointer, ≥768px, no reduced motion) and the square back-to-top button (after 300px) are on every interior page.
  - There is no site header or footer, as in the reference.

## Fixed in this pass
1. **Lede line-height (all Doc pages):** ours was 24/39 because `leading-relaxed` won; the reference is 24/33.6 from md up (text-xl's own line-height wins) and 18/29.25 on mobile. Added `md:leading-7` in `DocLayout`, and verified 33.6px.
2. **Lede width and size per template:**
   - Case studies have no max-width (the reference runs the full 998px).
   - /experience uses the Research lede: `mt-6 max-w-[64ch] text-lg`, which is 21.6/35.1 at 792px. The 1440 lede now measures 33.6px line-height with max-width none.
   - New `dekClassName` prop on `DocLayout`.
3. **About paragraph rhythm:** h2 → first paragraph and the gaps between paragraphs were 24 and are now 19.2 (`mt-4 space-y-4`). The outline button row margin-top is now 33.6 (`mt-7`) instead of 38.4, measured from the reference p → button gap. "Get in touch" and /experience "Resume" paragraphs also changed to `mt-4`.
4. **Case-study breadcrumb:** the reference shows the slug, lowercase with spaces ("Home / Work / search microservice"). Ours now shows "Home / Work / task manager".
5. **Case-study generated cover removed, then restored (owner requirement):** the reference case study has no hero media, but the owner brief asks for consistent abstract typographic covers when no image is supplied. `ProjectCover` renders under the chips on every case study: `project.image` when set, otherwise the generated cover (square, 1px border, no fake app UI), matching the comment in `content/types.ts`.
6. **Case-study "Technologies" section removed:** it was a numbered card grid that repeated the chip row under the lede. The reference has only the chip row.
7. **Case-study link row:** "All work" is plain muted text that turns accent on hover, with no arrow icon, as in the reference.
8. **WorkCard pills (shared with home):**
   - "Case study" no longer has a colour transition; the reference's is instant.
   - The "Details" hover uses `text-accent` instead of `text-primary`, which fixes light-mode AA contrast.
9. **Details modal focus:** the dialog box is now `tabIndex=-1`. Before, clicking non-interactive dialog text dropped focus to `<body>`; now focus stays in the dialog.
10. **Doc pages `<main>` is `tabIndex=-1`:** BackToTop focuses `#main` after scrolling, and before this the focus call did nothing on About, Experience, Contact and case studies.

## Modal behaviour (tested at 1440 and 390)
- **Open:** focus lands on "Close details", `body.style.overflow` is `hidden`, and wheel scrolling does not move the page.
- **Keyboard paging:** → goes from P·02 to P·03; ←← wraps from 02 to 01 (and from 01 to 16).
- **Buttons:** Next and Previous page correctly.
- **Focus trap:** Tab stays inside the dialog after 8 presses, and Shift+Tab wraps to the first control.
- **Closing:** Escape, an outside click and the X button all close it, and focus returns to "Details: DocScanner". A click inside the box does not close it.
- **Console:** no errors or warnings.

## Overflow and console
- At 320, 375 and 390, none of the interior pages scroll horizontally and none overflow inside `main`. The browser console shows no errors apart from the expected 404 resource error on /nope.
- **Homepage, for the home agent:** at 320–390, `.skl-tbranch` items and their chip `ul` in the Capabilities tree extend past the viewport. `body{overflow-x:clip}` clips them, so there is no scrollbar, but the content may be cut off.

## Deliberate differences (kept)
- **No progress bar at load.** The reference shows a full-width progress bar right after load (scaleX 1 at scrollY 0), which is a bug. Ours starts at 0.
- **Cards re-reveal with a capped delay.** Both re-reveal on scroll (once:false), but our delay is `(index % 4) * 0.08` instead of `index * 0.08`, so card 16 does not wait 1.2s.
- **404 card border** uses `--border`. The reference's bright foreground hairline comes from an undefined variable.
- **Content-driven differences:**
  - Cards have a tagline line.
  - Case studies have Overview/Role/Highlights sections instead of Problem/How it works/Results, plus the Role `dl`.
  - "Related projects" links carry a muted tagline.
  - /experience has job cards with bullets and chips, and a Skills section.
  - About has a "Selected projects" list.
- **Cursor is only enabled from 768px**, so a narrow desktop window keeps the native cursor. The reference hides it with nothing in its place.

## Known gaps
- An unknown `/works/<slug>` renders the 404 UI but returns HTTP 200. The slug lookup sits inside `<Suspense>`; the works agent documented this, and it needs a Proxy check or `instant = false`.
- Case studies are shorter than the reference because there is less content: no Problem/Approach/Results text in `content/projects.ts`.
