# Component catalog (foundation)

Primitives shared by every page. Server components unless marked **client**. Import with `@/…`.
All personal facts come from `content/*.ts`; never hard-code them in components.

## Conventions

- **Tokens** live in `app/globals.css`. Colors are HSL triplets (`--primary: 142 69% 58%`) exposed to Tailwind as
  `bg-background text-foreground bg-card bg-secondary text-muted-foreground border-border bg-primary text-primary-foreground`
  (+ alpha: `bg-primary/10`, `border-primary/50`). Use `text-accent` for accent **text** (slightly darker in light mode for AA),
  `text-primary` / `bg-primary` for fills. Raw CSS: `hsl(var(--primary) / .35)`.
- **Theme**: `html[data-color-mode="dark|light"]` + `html[data-accent="blue|cyan|green|orange|pink|purple"]`, set before paint
  by the head script (`lib/theme.ts`, keys `yb-dark-mode`, `yb-accent`). Variants `light:` / `dark:` follow the attribute.
- **Scale**: `html { font-size: 120% }` above 640px (1rem = 19.2px), 100% below. Use rem utilities like the reference.
- **Container**: `container-page` = full width + `px-5 md:px-8` gutters (no max-width: the layout fills the screen). Interior docs keep `max-w-4xl` (see `DocLayout`) because body copy needs a reading column.
- **Home sections**: `<section id="…" aria-labelledby="…-title" className="rule-t cv-auto py-20 md:py-28">` → `<div className="container-page">` → `<SectionHeading>`.
  `main section[id]` has `scroll-margin-top: 80px`.
- **Utilities**: `display-lg`, `mono-label`, `rule-t`, `rule-b`, `ghost-num`, `text-outline` (vars `--outline-width`, `--outline-color`),
  `text-outline-primary` (var `--outline-alpha`, default .35), `stretch-106|108|110|115` (font-stretch), `btn-push`, `cv-auto`, `cap-spot`
  (`--gx/--gy`), `.tech-chip`, `.nav-pill*`.
- **Easing**: `ease-out-expo` (`cubic-bezier(.16,1,.3,1)`), `ease-out-quad`, `ease-in-out-quad`, `ease-out-back` Tailwind timing utilities;
  `EASE_OUT_EXPO` array in `lib/utils.ts` for motion.
- **Animations**: `animate-marquee`, `animate-ping-ring`, `animate-rail-pulse`, `animate-caret` (2s pulse), Tailwind `animate-pulse`/`animate-bounce`.
  Keyframes also defined: `edge-pulse`, `circuit-base|flow|flow-reverse|bloom|halo|spin|rise|boxpulse|cloudpulse|quarter|glint`.
- **Reduced motion**: a global `@media (prefers-reduced-motion: reduce)` block stops CSS animations/transitions, shows all reveal
  states, hides ping rings and the name glint. motion.* animations honor it through `MotionProvider` (`reducedMotion="user"`).
  JS effects check `prefersReducedMotion()` / `useReducedMotionPref()` from `components/motion/useReducedMotionPref.ts`.
- **No-JS safety**: reveal hidden states only apply under `html.js` (added by the head script; removed after 4s if React never mounts).
- `cn()` in `lib/utils.ts` (clsx + tailwind-merge).

## lib

| Export | Use |
|---|---|
| `buildMetadata({ title?, description?, path?, image?, type?, noIndex? })` (`lib/seo.ts`) | `export const metadata = buildMetadata({ title: "About", path: "/about" })` → "About \| Yuvraj Baldaniya", canonical, OG, Twitter. Root uses `rootMetadata`. |
| `scrollToSection(id)`, `scrollToTop()`, `activeSection(ids)`, `NAV_OFFSET` (`lib/scroll.ts`) | Smooth in-page scroll 80px below the header with a re-target loop; scrollspy helper. |
| `ACCENTS`, `ACCENT_KEYS`, `themeScript` (`lib/theme.ts`) | Palette data / head script. |

## Layout chrome (`components/layout`)

| Component | Notes |
|---|---|
| `Header` **client** | Home header. Fixed 4.5rem; transparent → `bg-background/80` + blur after 40px; gradient hairline follows scroll; pill nav with scrollspy + `layoutId` indicator (lg+); status pill (`site.availability ?? "GET IN TOUCH"`, mailto, xl+); GitHub/LinkedIn(if set)/email + theme pill (md+); phone theme pair + hamburger. Mobile menu: Escape/outside click close, focus in/out, `aria-expanded/controls`. On non-home routes links go to `/#section`. Nav items in `components/layout/nav.ts`. |
| `Footer` | Mono row: credit, links (About `/about`, Works `/works`, Experience, Contact), email, `© {year} · All rights reserved` (year via `"use cache"` + `cacheLife("days")`). **`/about` and `/works` must exist** (interior page builders). |
| `ScrollProgress` **client** | Global 2px top bar (root layout). |
| `CustomCursor` **client** | Dot + ring; fine pointer ≥768px, no reduced motion. Add `data-cursor` to any non-link element that should grow the ring. |
| `SkipLink` | "Skip to content" → `#main`. Every page must render `<main id="main">` (add `tabIndex={-1} className="outline-none"`). |

## Theme (`components/theme`)

`ThemeToggle` **client**, `PalettePopover` **client** (`sheet` prop forces bottom-sheet mode), `MotionToggle` **client** ("Pause animations": html[data-motion="off"], persisted as `yb-motion`), `ThemeControls` (all three, `sheet?`, `motion?` default true),
`useColorMode()`, `useAccent()`, `setColorMode()`, `setAccent()`, `ThemeSync` (root layout only).

## Motion (`components/motion`)

| Component / hook | Props | Example |
|---|---|---|
| `Reveal` **client** | `as, y=24, duration=.6 (s), delay=0 (s), scale=1, fade=true, once=true, amount=.2, ease, className, id` | `<Reveal y={16} duration={0.45} delay={i*0.06} once={false}>…</Reveal>` · hero column: `<Reveal y={26} duration={0.8} fade={false}>` |
| `Stagger` **client** | `as, itemAs, className, itemClassName, step=.08, delay, y, duration, scale, fade, once, amount, ease` — wraps every child | `<Stagger as="ul" itemAs="li" step={0.07} y={16} scale={0.9}>{chips}</Stagger>` |
| `useInViewAttribute(ref, { amount, once, rootMargin, onChange })` **client** | Toggles `data-inview` on the element (style it in CSS). | custom reveals |
| `useScrambleText(phrases, { hold=1700, decode=520, charset })` **client** | Returns the display string. Pass a module-level array. | |
| `ScrambleText` **client** | `phrases, className, hold, decode` — visual text aria-hidden + sr-only phrase list | `> <ScrambleText phrases={site.taglines} /><span className="animate-caret text-accent">_</span>` |
| `Magnetic` **client** | `strength=.35, className` | `<Magnetic strength={0.3}>…</Magnetic>` |
| `SkewOnScroll` **client** | `max=2.2, className` | used by `SectionHeading` |
| `DrawUnderline` **client** | `className` | used by `SectionHeading` |
| `OutlinedNumber` (server) | `label` ("01"), `className` | outline only, as on the live reference (its fill wipe never fires) |
| `CountUp` **client** | `value, from=0, pad=0, prefix, suffix, duration=1500, className` | `<CountUp value={s.value} pad={2} suffix={s.suffix} className="font-mono text-3xl font-semibold text-accent md:text-4xl" />` |
| `PingRings` | `className` (ring color; default `border-white/80`). Parent: `relative rounded-full`. | built into `PillButton rings` |
| `Marquee` | `duration=20, pauseOnHover, copies=2 (even), className, trackClassName, groupClassName, decorative` | Outline strip: `<Marquee decorative className="rule-t py-6"><span className="text-outline-primary pr-8 text-4xl md:text-6xl font-extrabold uppercase tracking-tight stretch-110 whitespace-nowrap">Let's build something useful ·</span>…</Marquee>` · capability track: `duration={32} pauseOnHover` |
| `MotionProvider` **client** | root layout only | |

## UI (`components/ui`)

| Component | Props | Notes |
|---|---|---|
| `SectionHeading` | `number, title, titleId?, subtitle?, className` | Outlined number + `h2.display-lg` (skew) + wavy underline + muted subtitle (`mb-12 md:mb-16`). |
| `TechChip` | `children, as="span"\|"li", className` | `.tech-chip` |
| `PillButton` | `href` (link) **or** `onClick` (button; client parents only) · `variant="primary"\|"secondary"\|"accent"\|"ghost"`, `size="md"\|"sm"`, `icon`, `iconFirst`, `rings`, `magnetic` (bool \| strength), `external` (default for http), `download`, `aria-label`, `className` | Internal routes → `next/link`; mailto/files/hash/external → `<a>`. External adds `target=_blank rel="noopener noreferrer"` + sr-only note. |
| `ExternalLink` | `href, children, icon=true, iconClassName, aria-label, className` | ↗ icon nudges on hover; sr-only "(opens in new tab)". |
| `Breadcrumb` | `items: { label, href? }[]`, `className` | `mono-label mb-10`; last item `aria-current="page"`. |
| `DocLayout` | `breadcrumb, eyebrow?, title, titleMaxCh?, dek?, children` | Interior Template A, renders `<main id="main">` + `h1.display-lg`. No Header/Footer on interior pages (reference). |
| `DocSection` | `id, title, children, className` | `section.rule-t.mt-16.pt-10` + `h2.text-2xl.font-extrabold`. |
| `BrandIcon` | `name="github"\|"linkedin"`, `className`, `title?`, `outline?` | Simple Icons paths (CC0), `fill: currentColor`; `outline` = lucide-style 2px line glyph (contact tiles). |

## Home (`components/home`)

`app/page.tsx` composes: `Header` → `<main id="main">` [`Hero` (#hero), `NameMarquee`, `CapabilityMarquee`, `Stats`,
**01** `ShipPipeline` (#pipeline), **02** `SelectedWork` (#projects), **03** `StoreApps` (#apps), **04** `AllWork` (#all-work),
**05** `Capabilities` (#skills), **06** `ExperienceSection` (#experience), **07** `EngineeringNotes` (#notes),
**08** `Background` (#background), **09** `FunAndGames` (#games), **10** `ContactSection` (#contact)] → `OutlineMarquee` → `Footer` → `HashLanding` → `Guide` (Byte, the robot guide: intro, 9-stop tour, drag, mute, hide; `components/guide/`).

The numbers are the `SectionHeading number` prop and must stay in document order. When inserting or moving a section:
1. renumber every `SectionHeading` after it;
2. add a `--cis` placeholder height for the new id in `app/globals.css` (it has `cv-auto`);
3. update `HOME_SECTION_ORDER` in `tests/helpers.ts` — `tests/home-sections.spec.ts` asserts the ids and numbers match the page;
4. if it is in the header nav, update `components/layout/nav.ts` **and** `HOME_SECTIONS` in `tests/helpers.ts`.

`HandwrittenName` **client** (`className`, `heading=true`): two SVG lines of Caveat glyph outlines (`components/home/name-paths.ts`,
generated by `npm run gen:name` → `scripts/generate-name-paths.mjs`; OFL notice in `docs/fonts/Caveat-OFL.txt`), stroked 5px, period in
accent; CSS draw-in + looping glint. Renders the page's sr-only `<h1>{site.name}</h1>` — the Hero must not add another h1.

## Interior doc helpers (`components/doc`) and SEO (`components/seo`)

| Export | Notes |
|---|---|
| `OutlineButton` (`href, icon?, download?, className`) + `ButtonRow` | Square outline CTA from the reference About page (radius 0, instant accent hover, trailing ↗). Routes → next/link, http → new tab. |
| `TimelineEntry` (`title, meta, children`) | `border-l-2 border-primary/50 pl-5`, bold h3, accent mono meta, muted body. |
| `formatMonth("2025-07")` → "Jul 2025", `formatRange(start, end)`, `joinList([...])` (`components/doc/format.ts`) | No Date parsing, so no timezone shift. |
| `SiteJsonLd` | Person + WebSite graph, rendered once in the root layout (every page). |
| `JsonLd({ data })`, `BreadcrumbJsonLd({ items: [{ name, path }] })`, `PERSON_ID` | Per-page structured data (escapes `<`). Article/CreativeWork can reference `{ "@id": PERSON_ID }`. |
| `renderOgImage()` (`components/seo/OgImage.tsx`) | 1200×630 brand card used by `app/opengraph-image.tsx` + `app/twitter-image.tsx`; static fonts in `assets/fonts/` (OFL). |

`buildMetadata()` now always sets OG/Twitter images (the generated site card unless `image` is passed; a route's own
`opengraph-image` file still wins). `lib/seo.ts` also exports `absoluteUrl(path)` and `TITLE_TEMPLATE` (root title template `%s | Yuvraj Baldaniya`).

## Reference-derived home sections (gowthamdev.vercel.app)

These sections and the features in them were modelled on `https://gowthamdev.vercel.app/`. **Only the structure was
taken.** That site's owner, employers, products and metrics are blocked from ever rendering here by
`REFERENCE_STRINGS` in `tests/content.spec.ts`; add to that list before borrowing from a new reference.

| Component | Section | Notes |
|---|---|---|
| `ShipPipeline` | 01 `#pipeline` | Lead + `PipelineCards` + `FlowDiagram` + `BuildSteps` + `StackWall`. All copy from `content/pipeline.ts`. |
| `PipelineCards` | — | Six capability cards (`pipelineCards`), 3/2/1 columns. Chips are `TechChip`. |
| `FlowDiagram` | — | `<figure>` + `<ol class="flow-track">`, one `li` per stage. Connectors are `::before`/`::after` in `pipeline.css` so they never reach the a11y tree. Row from 900px, stacked below. |
| `BuildSteps` | — | `<ol>` of the six numbered steps, so the order survives without the numerals. |
| `StackWall` | — | Brand-mark grid reusing `TECH_TILES` + `TechIcon`. The "N tools in daily use" badge is `toolCount`, derived from `content/skills.ts` — never typed by hand. |
| `StoreApps` | 03 `#apps` | Shelf of `liveProjects` only (`storeStatus: "live"`), each with its downloaded `icon`, category, year and real store buttons. Unreleased apps are excluded by design — a "live on the stores" section must not pad itself with them. No install counts or ratings: none are confirmed, and a test fails the build if such a string appears. |
| `AllWork` | 04 `#all-work` | Compact index of all `projects`, each row a link to its case study. The right column shows release state: `LIVE · <year>` (accent), `INCOMING`, or the year / "—" when `storeStatus` is null. |
| `NameMarquee` | — | Decorative name + role band under the hero (`aria-hidden`: the same words are already the h1 and hero eyebrow). `bleed-x marquee-fade`. |
| `HeroPanel` | `#hero` | Hero side card; counts come from `projects.length` and `toolCount`. |
| `LocalTime` **client** | `#contact` | IST clock via `useSyncExternalStore` (server snapshot `null`, so hydration always matches). Not `useEffect` + `setState` — the `react-hooks/set-state-in-effect` lint rule rejects that. |
| `ContactForm` **client** | `#contact` | `useActionState(submitContact)`. Inline field errors with `aria-invalid`/`aria-describedby`, one `role="status"` live region, off-screen honeypot, values preserved on a failed submit. |

### Contact form delivery

`app/actions/contact.ts` validates with `lib/contact.ts`, rate-limits per IP (3 per 10 min, in-memory), then:

- **`RESEND_API_KEY` set** → the message is emailed to `site.email` with the sender as reply-to → `status: "sent"`.
- **not set** → `status: "unconfigured"`, and the form offers a prefilled `mailto:` instead. It never reports success
  for a message it did not send.

Optional `CONTACT_FROM_EMAIL` overrides the verified sender. `/privacy` documents exactly this behaviour — update it if
the transport changes.


## Full-bleed strips and edge fades

Two utilities in `app/globals.css`:

- **`bleed-x`** — negative inline margins (`-1.25rem`, `-2rem` from 768px) that exactly cancel the `container-page`
  gutter, so a strip runs edge to edge. Deliberately not `100vw`: that is wrong by the scrollbar width and causes
  horizontal scroll.
- **`marquee-fade`** — a `mask-image` gradient that dissolves both ends of a strip over `clamp(1.5rem, 6vw, 6rem)`, so
  items fade in and out instead of being sliced at the viewport edge. The mask is **dropped on `:focus-within`** so a
  keyboard-focused link can never sit invisible inside the faded zone.

Applied to `NameMarquee`, `CapabilityMarquee` (both), `OutlineMarquee` (fade only — it already sits outside `main`) and
`Stats` (bleed only — it does not move).

## "View more" in `WorkGrid`

`WorkGrid` takes an optional `initialCount`. Every card is still rendered and still reachable from the Details modal;
the extras get `hidden`, which also removes them from the accessibility tree, so `aria-expanded` on the toggle reports
the real state. Home `SelectedWork` passes `initialCount={8}` over all 25 projects and keeps a plain link to `/works` as
the no-JS path.
