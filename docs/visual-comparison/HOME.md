# Homepage visual and motion comparison (ours vs mhabir.dev)

Date: 2026-10-26. Ours: `http://localhost:3100/` (dev server). Reference: `https://mhabir.dev/`.

## Method

- Playwright with system Chrome, launched with the anti-throttling flags. Screenshots go through CDP `Page.captureScreenshot`.
- Viewports: 1440×900, 1280×800, 768×1024 (desktop context), and 390×844, 375×812, 320×640 (`isMobile` + `hasTouch`).
- For each site and viewport the script:
  1. loads the page and waits 4.5 s, so the load sequence finishes;
  2. scrolls to the bottom in thirds of the viewport, so reveals fire and lazy sections lay out;
  3. takes a shot every 0.9 viewport, settling 1.3 s each;
  4. takes a section-aligned shot for every section (section top at y = 0, settled 1.5 s).
- Section pairs: experience, projects, skills ↔ blog/notes, education/background, games, contact, and page bottom (marquee + footer).
- Computed-style dumps of the header and hero, plus the first section heading, were compared value by value at 1440 and 390.
- Hover and state crops were captured on both sites from the same selector: nav pill, primary CTA, project card, tech chip, header at scrollY 0 / 200 / 2000, mobile menu open at 390, and the Details modal.
- Scripts and raw shots live in the session scratchpad. They are not part of the repo:
  - Scripts: `pw/cmp-*.mjs`.
  - Raw shots: `compare/home/{before,after}/{ours,ref}-<vp>/`.
  - Montages: `compare/home/montage-{before,after}/`.

The montages kept in this folder are for local QA only. Each one has ours on the left (or top) and the reference on the right (or bottom).

| File | What it shows |
|---|---|
| `home-1440-fold.png` | Hero and header at 1440 |
| `home-1440-experience-before.png` / `-after.png` | Section number fill and full-width section rule, before and after the fix |
| `home-1440-projects-after.png` | Card grid with the Details button and the lead-title line height |
| `home-1440-background-after.png` | First-row rule and spacing |
| `home-1440-contact-after.png` | Say Hello icon and gap, line-style social glyphs, ring clipping |
| `home-768-skills-after.png` | Tablet tiles |
| `home-390-fold.png`, `home-390-projects-after.png` | Phone hero and cards |
| `home-320-header-before.png` / `-after.png` | Hamburger pushed off-screen at 320, then fixed |

## Discrepancies found and what happened to them

### Fixed

1. **Section container and rules (all sections, every width).**
   - Before: each section was full-bleed with the container inside it, so the `rule-t` hairlines ran edge to edge (1440 px wide at x = 0).
   - Reference: `main` is the `max-w-6xl px-5 md:px-8` container and the sections sit inside it, so the rules stop at the content edge (1305.6 px at x = 67.2 on 1440; 350 px at x = 20 on 390).
   - Fix: `<main>` is now the container and the inner per-section containers were removed (Hero, CapabilityMarquee, Stats, Experience, SelectedWork, Capabilities, EngineeringNotes, Background, FunAndGames, Contact).
   - Side effect, now matching the reference: `cv-auto` paint containment clips the Say Hello pulse rings at the container's left edge.
   - Measured after the fix: the section box is 67.2 / 1305.6 at 1440 and 20 / 350 at 390, identical to the reference.
2. **Section numbers filled green.** Our `OutlinedNumber` ran the fill wipe. The live reference only ever shows the outline: the wipe is coded but never fires, and the audit marks it Not observed. The fill copy and its CSS were removed, so the numbers are now an Archivo 800 outline with a 1.5 px stroke at 55 % accent, as on the live site.
3. **Hero eyebrow letter-spacing.** Ours was 0.42 px because `tracking-wide` won; the reference is 0.336 px (16.8 px) / 0.26 px (13 px), because `.mono-label` wins. Removed `tracking-wide`.
4. **Home project cards had no Details button.** The reference home cards have "Details", which opens the paging modal. `SelectedWork` now renders through `WorkGrid`, which gained optional `spans` / `leadEvery` props for the 7/5, 6/6 rhythm. The modal pages through the featured projects. Checked: opens at "P·02 / 8", → goes to P·03, Escape closes and focus returns to the Details button, no console errors. `/works` is unchanged (16 cards, 2 columns, 16 Details buttons).
5. **Lead card title line height.**
   - Before: ours was 42.2 px (`md:leading-[1.1]`). The reference is 38.4 / 38.4, because Tailwind v3 keeps `text-2xl`'s 2rem line height under `md:text-[2rem]`.
   - Fix: now `md:leading-[2rem]`.
   - A grep for other `text-*` + arbitrary-size combinations found no other place where Tailwind v4's ratio-based line height differs from v3.
6. **Background rows.**
   - Reference rendering: the first row keeps its top hairline (in the reference CSS `rule-t` beats `border-t-0`) and has no top padding (`pt-0`). The period line is `mt-1.5`.
   - Ours had dropped the first rule, kept 19.2 px of padding, and used `mt-2`.
   - Fix: changed to `rule-t first:pt-0` and `mt-1.5`.
7. **Contact Say Hello.** The reference uses a fixed 16 px mail glyph with `gap-2.5`; ours had a 19.2 px icon with `gap-2`. Fixed.
8. **Contact social tiles.** The reference uses line-style glyphs (lucide `github` / `linkedin` outlines, 2 px stroke). Ours used filled Simple Icons there. `BrandIcon` gained an `outline` variant, used only in the contact tiles. The header and hero keep filled glyphs, as the reference does (react-icons Simple Icons).
9. **Phone header overflow at 320–359 px.**
   - The longer owner name (logo 185 px versus the reference's 164 px) pushed the hamburger to x = 295–335 at 320, so it was cut off at the screen edge.
   - Fix: below 360 px the header-bar sun/palette pair is hidden. The same controls are in the open menu, so nothing is lost.
   - Measured after the fix at 320: logo 20–205, hamburger 260–300.
   - At ≥ 360 px nothing changed.
10. **Robustness.**
    - `WorkCard` no longer throws when `getTotalLength()` is called on a rect that isn't rendered. It was seen once as 8 page errors during a hot reload.
    - The header's bottom progress line now follows scroll directly, without the spring, under reduced motion, matching `ScrollProgress`.

### Verified equal (no change needed)

- **Header geometry:** 86.4 px tall (72 on phones), container 1382.4 px, logo 21.6 px / 800 / stretch 110 %.
- **Nav pill:** 54.8 px tall, bg card/60, blur 4 px, item padding 7.2 × 19.2. The hover label roll matches the reference crop.
- **Status pill:** 11 px mono, padding 7.2 × 16.8.
- **Header scroll state:**
  - At scrollY 200: bg background/80 + blur(12 px), and the bottom gradient line fades in.
  - No height change.
  - Both progress lines track scroll; the scaleX ratio difference comes from page height.
- **Mobile menu at 390:** push-down panel at y 72, 330 px tall, links 16 px / 500 / 44 px rows, nav turns background/80. It looks the same as the reference crop. Ours adds Escape, outside-tap close and focus handling.
- **Hero (1440 and 390):** these all match within 0.1 px.
  - Column widths (794 / 360), eyebrow box (50 px tall, padding 12 × 24), name line height 107.5 / 48 px.
  - Glyph button 124 × 82.6 / 76 × 50.6, tagline mono 19.2 / 14 px, bio 21.6 / 33.6 px.
  - CTAs 201.7 × 57.6 and 162 × 59.6 (168 × 48 / 135 × 50 on phones), social row `mt-8`, figure 360 × 402, caption 15.36 px.
- **Section heading:**
  - h2 64.8 / 32 px, weight 800, stretch 108 %, ls −1.62 px; number 72 / 48 px.
  - Underline 230 / 190 × 10, subtitle 19.2 / 16 px muted, max 806 px.
- **Experience, stats, marquee strip, skills tiles, notes carousel controls, games card, contact headline, outline marquee, footer:** the section shots line up apart from content.
- **Hover states:** the nav pill label roll and cursor ring, primary CTA (opacity .9 + ring), project card border trace (2 px accent rect), and tech-chip glow all match the reference crops.
- **Load sequence (ours, sampled every frame):**
  - The hero column starts 26 px down at full opacity and rises over about 0.8 s with expo-out. There is no fade.
  - Each name stroke draws in about 900 ms, with a 90 ms stagger starting at 150 ms. The shine starts about 1.5 s later.
  - The tagline holds 1700 ms, then decodes left to right over 520 ms with the `A–Z01<>/#$%&*` charset, keeping spaces.
  - This matches the reference timings. Our name has more strokes (16 letters versus 11), so the full write-on ends later (about 3.3 s versus 2.6 s).

### Remaining differences: content only (not changed)

- **Owner content:**
  - Name glyphs: Caveat-based outlines rather than the reference's handwriting.
  - The phone/circuit glyph replaces the brain image, and the "YB" monogram portrait replaces the photo collage.
  - Eyebrow text, bio length, stats values and labels, project and note content, generated note covers instead of article thumbnails.
  - Tagline phrases, tiles and the mind map (14 owner skills versus 7 categories).
  - "Career" column instead of "Research", no Beyond Code section (so Fun & Games is 06 and Contact is 07), no LinkedIn / Medium / Facebook / Instagram links.
  - Footer links, status pill "GET IN TOUCH" instead of "OPEN TO WORK".
- **Knock-on effects of that content:**
  - Our hero is 976 px tall at 1440 versus 937, because the bio has 4 lines. The scroll-down arrow therefore sits just below a 900 px fold.
  - The eyebrow wraps to two lines at 390 and below.
  - Section and card heights differ.
  - The name write-on lasts longer.
- **Additions kept on purpose:**
  - Project tagline line on cards, the "or write to" email line, the Resume tile.
  - 44 px touch targets for hero socials on phones (the reference uses 38) and notes arrows (the reference uses 40).
  - Escape and focus handling in the menu and modal, and "Read case study" in the modal.

### Deliberate deviations from reference quirks (not reproduced)

- **Writing/Notes extra indent.** The reference's blog section nests a second `max-w-6xl px-8` container, so its heading and carousel sit 38.4 px further right than every other section. We keep Notes aligned with the other sections.
- **Mind map at 768–1023.** The reference shows a clipped, horizontally scrolling mind map there. We show the vertical tree below 1024 (home-b's decision).
- **Header at 1024.** The reference's right cluster is cut off at the screen edge. Ours fits (cluster ends at 1014 px) but uses part of the 38 px gutter.

## Checks after the fixes

- No horizontal overflow: `scrollWidth == clientWidth` at 320, 375, 390, 768, 1280 and 1440.
- A scan for elements extending past the viewport found only things the reference also clips: the CTA pulse rings, the sr-only skip link, and Capabilities tree items, which sit 32 px to the right while waiting to reveal and are clipped by `body` until they animate in.
- No console errors, warnings or hydration messages on a fresh load plus a full scroll at all six viewports.
- Reduced motion (`reducedMotion: 'reduce'`, 1440 and 390): every text node in every section is fully opaque right after jumping to it. The only running animation is a 0.01 ms header-line transition.
- `npx tsc --noEmit` and `npx eslint app components lib` are clean.
