# Content TODO

> **Updated 2026-11-26 from the owner's app tracker.** Store links, publisher
> accounts, launch years and release state for 21 apps came from that sheet and
> are no longer open questions. The big correction: six apps this file and the
> site previously treated as shipped are **not released yet**. See
> "App tracker import" below.

These are items the owner needs to supply or confirm. Until then the site shows honest fallbacks, so nothing is invented. Every value lives in `content/*.ts`.

## Act first

- **Taskmanager-backend `.env` (security).** The public GitHub repo `yuvrajbaldaniya11/Taskmanager-backend` has a committed `.env` file.
  1. Rotate every secret in it (database URI, JWT secret and so on).
  2. Remove the file from the git history and add `.env` to `.gitignore`.
  3. Then put the "Backend repo" link back in `content/projects.ts` (task-manager `repoUrls`; a comment there marks the place). The site hides that link until then.
- **Resume PDF.** `public/resume/yuvrajbaldaniya.pdf` is a redacted copy of the original. The street address and phone were replaced by "Surat, Gujarat, India" and the email. It is safe to keep. For a cleaner file, re-export from Canva without the address and phone and replace it. Set `site.resume` to `null` to hide every Resume button.
- **Canonical domain.** Canonical URLs, `og:image`, the sitemap and robots.txt use `site.url`. That comes from `NEXT_PUBLIC_SITE_URL` and falls back to `https://yuvrajbaldaniya.vercel.app`. Confirm the production domain and set the env var before deploying.

## Profile

- **Portrait.** `site.portrait` is `null`, so the hero frame shows a "YB" monogram. To use a photo:
  1. Add a square photo (800×800 or larger) under `/public/images`.
  2. Set `site.portrait` to its path.

  The frame, grayscale-to-colour hover and caption are already wired.
- **LinkedIn.** `site.social.linkedin` is `null`, so only GitHub and email show. Add the real profile URL to show the icon in the header, menu, hero, contact and footer.
- **Availability pill.** `site.availability` is `null`, so the pill reads "GET IN TOUCH" and opens mail. Set it, for example to "OPEN TO WORK", only when the owner confirms.
- **Beyond Code section.** The reference's interests section is omitted because no hobbies or interests were supplied. Supply them if the section is wanted.
- **Background "Career" column.** The reference column is "Research", and there is no owner research. The column lists roles from `content/experience.ts`. Replace it if there are certifications or publications to show.
- **Engineering Notes.** The 24 articles in `content/notes/*.md` are technical write-ups with no publication dates and no personal stories. Scenarios inside them are labelled "Illustrative example". If you want dates, add them per note yourself; the site does not make them up.

## Capability claims to confirm (`content/skills.ts`)

The Capabilities section lists 63 skills in 8 groups. Each label is backed by the resume, the app source code, or the capability brief from 2026-10-27. These items are on the list only because the brief named them. No code in the reviewed repos shows them, so confirm each one or remove it:

- **Frontend:** React.js (web), React Query, Context API
- **Mobile:** Expo & development builds
- **Native Integrations:** Camera, File uploads
- **Release & Maintenance:** Release builds & signing (the label covers the keystore and Play App Signing)
- **AI Tools:** ChatGPT. Claude Code, Claude, Cursor and Google Antigravity are installed on the owner's machine. ChatGPT was picked as the fifth tool without evidence; swap it if another tool (for example GitHub Copilot) is used more.

Two more are worth knowing:

- **Crashlytics was added with code evidence.** It is imported in the Candlestick, Message App and QR Scanner sources. That makes the Firebase group 7 services, so the "Firebase services integrated" stat on the home page changed from 06 to 07.
- **Excluded for lack of evidence:** Cloud Storage, Performance Monitoring, ad mediation SDKs, and subscription or in-app purchase SDKs. Add them only if a project actually uses them.

The Engineering Notes mention these tools as general technique, not as a claim about your projects. One article is time-sensitive: Notifee's GitHub repository has been archived, after a maintenance notice was added to its README on 2026-04-07. The FCM and navigation articles say so. Notifee stays on the Capabilities list because earlier apps used it.

## Projects (`content/projects.ts`)

Each project's `needsVerification` list drives the "More details coming soon." line on its case study. That line shows when anything other than screenshots is missing: 15 of 16 projects today. Task Manager only lacks screenshots, so it has no note.

| Project | Missing |
|---|---|
| All 16 | Screenshots |
| All except Task Manager | Year and store links |
| Scaniz | Confirm the "QR Scanner" codebase is the published Scaniz app |
| Password Manager | Feature summary, including the encryption and storage approach |
| LoveJoy, DocScanner, MoneyTracker, WorldClock, Auto Clicker, Truth or Dare, Pickup Line Generator, Daily Hacks, Photo & Video Resizer | Feature summary and tech tags |
| UnifiedClubs | Feature summary |
| Prank Sound | Tech tags |

How to add each item:
- **Screenshots.** Put files under `/public/projects/<slug>/` and list them in `screenshots`; that adds a Screenshots section. Set `image` to replace the generated typographic cover.
- **Store links.** Add confirmed Play Store and App Store URLs to `storeUrls`, and any website to `liveUrl`. The buttons then appear on the card, in the modal and on the case study.
- **Year.** Set `year`.
- **Clearing the flag.** Remove an item from `needsVerification` once it is confirmed.

## Keep in sync

- **"Apps & projects" (16).** This stat is set by hand in `content/site.ts`. Update it if projects are added or removed. (The Firebase count is computed from the skills Firebase group.)
- **Header icon gap.** Header GitHub and email icons are hidden between 1024 and 1279px to make room for the Pause switch. If LinkedIn is added, check the header at 1024px.

---

## Added from the gowthamdev.vercel.app pass (2026-11-24)

The home page now follows that site's section architecture. Three new sections are built and wired but are waiting on
owner-supplied data; each one degrades honestly in the meantime rather than inventing anything.

### 1. Screenshots — app previews and case studies

Filled on 2026-12-24 and 2026-12-25 for 34 projects (256 screens). They drive three places:

- **Home `#projects`: App previews.** The reference's "Selected work" stack: one card per app with `showcase: true`,
  sticky from lg, the covered card shrinking to 94% and dimming as the next slides over it, and three phones fanned in
  the app's colour (`tint`) on the right. Order and choice of the three screens: `previewScreens` (left, centre,
  right). Components: `components/home/AppPreviews.tsx`, `components/work/ScreenFan.tsx`.
- **Work cards** (home grid and `/works`): a strip of the same three phones on top of the card.
- **Case study `/works/<slug>`:** the screens replace the generated cover — logo, a phone that pages through every
  screen (pauses on hover, focus, reduced motion and the Pause switch), then "Onboarding" and "Features" strips with a
  caption per screen. Component: `components/work/PhoneCycler.tsx`.

The list of screens is `content/screens.ts` (path, alt text, onboarding or feature, size). Files are 720px-wide WebP
under `/public/projects/<slug>/`, status and navigation bars cropped.

| App | Source of the screens |
|---|---|
| Candlestick & Virtual Trading, Candlewise Y2K, Candlestick Charts – Trading, Candlestick Patterns – Trading, Trailhead | Expo web build run locally, captured at iPhone size (390×844 @3x) |
| Milan | Same, in the app's built-in demo mode, so every Star, chat and balance is demo data |
| Candlestick | Released Android app on a test phone, offline so no ads show (no web build: React Native CLI) |
| Calendar Planner | The app's own QA captures (`docs/evidence` in its repo), test data only |
| Social Media Blocker | Its Figma design exports, labelled "from the design file" everywhere they show (`screenshotSource: "design"`) |
| LoveJoy, DocScanner, MoneyTracker, WorldClock, Auto Clicker, Photo & Video Resizer, Password Manager, Candlestick Night | Frames the owner exported from the "Avatari Apps (Copy)" Figma file on 2026-12-25, also `screenshotSource: "design"`. MoneyTracker, WorldClock, Candlestick Night, the Password Manager home and LoveJoy's onboarding came out at 1x (375–390px wide), so they look softer than the 720px ones: re-export those frames at 2x and drop them in under the same file names to sharpen them. Names, photos and logins on them are the designs' placeholder content; LoveJoy's chat, partner-account and profile screens were left out because they show a person's name or user names |
| Evergreen Basket | Customer app: the plain app screens from its Google Play listing. Delivery partner app: its own listing ("Evergreenbasket partner"), the partner's name blurred. Both in the phone frame, in their own strips (`group`). Admin, seller and storefront web screens still to come: they need a sign-in to the live panels (the source repo `GloseryApp---10-Minute-Deliveries` is empty), and are then added with `frame: "browser"` |
| Scaniz, Pickup Lines, Truth or Dare, Prank Sound, Messages, Lobby | Their Google Play listing art, which already draws a device and a caption, so it is shown as plain cards (`frame: "none"` per screen, `screenshotSource: "store"`). Duplicate tablet uploads were dropped, and so was Scaniz's "My codes" screen, which shows a phone number |
| Taali | Its live site at iPhone size, signed in by the owner in a separate browser profile (the build is private behind sign-in). Admin pages left out: they name each song's source. Icon from the site's web manifest |
| TicTacToe | Its dev build on the owner's test phone (vivo), the JS served by Metro from a scratch copy of the repo; robot opponent and the player's own stats only |
| Contacts Pine, Iris and Calm, Messages Blue, Messages Glass | Their builds on the same phone, inside a temporary Android user created for the capture and deleted afterwards, holding only 20 made-up contacts (555-01xx numbers, example.com emails). The owner's own contacts and messages were never on screen. Messages Glass runs in its own demo mode (the app's fictional fixtures, never the phone's SMS store). Messages Blue has no demo mode: a debug build from a scratch copy, under a separate package id (`com.hippo.messages.capture`) and never given SMS permission, swapped its native SMS module for made-up conversations; its intro screens are from the installed build. The repos were not changed |
| This Portfolio | The dev server at iPhone size, dark theme |
| Daily Hacks, UnifiedClubs | Their repos (VrajGaudani on GitHub; React Native CLI, no web build) run on Expo web through react-native-web in a scratch copy, with web stand-ins for the gradient and icon modules. The repos were not changed. Names, events and posts are the apps' own placeholder data |

Store listings were downloaded locally (never hotlinked) and only the phone screenshots were kept. Candlestick and
Candlestick & Virtual Trading keep their own captures; their store art is newer marketing and was not added. Note the
Virtual Trading listing says "150+ lessons" and "15+ languages" while the code has 66 lessons: confirm which is current
before quoting either.

Evergreenbasket.com could not be captured past its location sheet: on 2026-12-24 it answered "We are not available at
this location" for every Delhi-NCR point tried, so its storefront shows no products.

Still without screens: Task Manager.
- Task Manager (Expo, no web dependencies) needs its back end to show more than a login screen.
Contacts Calm uses its store feature graphic as the cover.

To add screens for a project: put the files under `/public/projects/<slug>/`, list them in `content/screens.ts`, point
the project's `screenshots` at them, and set `tint` (and `showcase` / `previewScreens` for the home stack).

> The old "At Phone Size" section (auto-panning phone, removed on the owner's instruction 2026-11-26) is **not** back.
> The previews above follow the reference's "Selected work" cards instead.

**App icons** for the new and existing workspace apps were taken from each repo (`assets/icon.png`, or the Android
launcher icon); Taali's from its site's web manifest, Password Manager's from its repo. **Placeholder logos**
(2026-12-25, owner: "simple logo for now, change later"): Milan, Social Media Blocker, This Portfolio, Daily Hacks and
UnifiedClubs, and DocScanner, MoneyTracker, WorldClock, Photo & Video Resizer and Candlestick Night, and LoveJoy, use a
simple mark drawn for the portfolio (`/public/apps/<slug>.png`); replace the file to swap it. Auto Clicker's logo is
the app-icon artwork from its Figma page. TicTacToe's logo is the repo's own `src/assets/LogoIcon.svg` on a
dark purple tile, because its launcher icon is still the default template one.

### 2. Store URLs and app icons — fills in `#apps` (The App Portfolio)

Every tile currently reads "Store listing not linked yet" because `storeUrls` is `null` for all 16 projects. Add real
Play Store / App Store URLs to `storeUrls` in `content/projects.ts` and the buttons appear per app.

**App icons.** Each project also has an `icon` field (`content/types.ts`). Set it to a square PNG under
`/public/apps/<slug>.png` — 512×512, the same art the store listing serves — and the `#apps` shelf swaps the generated
two-letter monogram for the real icon. Download the files rather than hotlinking the store CDN, so the page does not
depend on an external host. `icon: null` keeps the monogram.

**Deliberately not copied from the reference:** install counts ("500K+ downloads") and star ratings. None are confirmed
for this owner, so the section claims neither, and `tests/home-sections.spec.ts` fails the build if a download count or
rating string ever appears there.

### 3. Contact form delivery — `#contact`

The form validates, rate-limits and reports its outcome, but a fresh deployment has no mail transport, so it tells the
visitor that and offers a prefilled `mailto:` instead of pretending to send.

To deliver to the inbox:
1. Create a [Resend](https://resend.com) API key and verify a sending domain.
2. Set `RESEND_API_KEY` in the deployment environment (and `CONTACT_FROM_EMAIL`, e.g. `Portfolio <hello@yourdomain>`,
   once a domain is verified — without it the Resend test sender is used).

Messages go to `site.email` with the visitor's address as reply-to. Nothing is stored. `/privacy` describes exactly
this; update that page if the transport changes.

### Deliberately not implemented

- **The EN / தமிழ் language toggle.** The reference offers a second language. Doing that here honestly means real
  translations of 16 project entries, 24 articles and all UI copy — a content job, not a code job, and a toggle that
  silently does nothing is worse than no toggle. If a second language (Gujarati or Hindi) is wanted, say so and it can be
  built on `next-intl` with the content files split per locale.
- **The reference's AI-agent platform section.** It documents work this owner has not done. `#pipeline` is the same
  shape — deep-dive cards, flow figure, numbered build steps — applied to the owner's real specialism: React Native from
  design handoff to a signed store release. Copy lives in `content/pipeline.ts`.
- **Install counts, ratings, uptime figures and team sizes.** Not confirmed anywhere, so not shown.

### Keep in sync

- **Section numbers.** `SectionHeading number` runs 01–10 in document order. `HOME_SECTION_ORDER` in `tests/helpers.ts`
  asserts it; see the checklist in `docs/COMPONENTS.md` before adding or moving a section.
- **`--cis` placeholder heights.** The new sections have estimated `contain-intrinsic-size` values in
  `app/globals.css`. Re-measure them (they only affect scrollbar stability before first paint) if the content changes
  substantially.


---

## App tracker import (2026-11-26)

The owner supplied their full app tracker. What changed:

### Now confirmed (was "needs verification")

| App | Release | Play | App Store | Year | Publisher |
|---|---|---|---|---|---|
| Candlestick | live | ✅ | ✅ | 2025 | RandomHub |
| Scaniz | live | ✅ | ✅ | 2025 | RandomHub |
| Pickup Line Generator | live | ✅ | ✅ | 2025 | Star link Apps |
| Truth or Dare | live | ✅ | — | 2026 | Star link Apps |
| Prank Sound | live | ✅ | — | 2026 | Star link Apps |
| Message App | live | ✅ | — | 2026 | Hippo Tech Apps |
| Lobby *(new)* | live | ✅ | — | 2026 | Bond Play Studio |
| Candlestick & Virtual Trading *(new, 2026-11-26)* | live | ✅ | — | ? | Hippo Tech Apps |

All eleven URLs were checked and return 200. Icons were downloaded from those
listings with `npm run fetch:icons` into `/public/apps/` and wired to each
project's `icon`.

### Correction: six apps were NOT shipped

The tracker lists **DocScanner, MoneyTracker, WorldClock, Auto Clicker,
Password Manager (Vaultix) and Photo & Video Resizer** as not released. The
site previously described them as part of a released portfolio. Their
`storeStatus` is now `"incoming"`, their copy says "not released yet", and they
are excluded from the "On the Stores" shelf. **Nothing unreleased is presented
as shipped.**

### Added from the tracker (8 new, all incoming)

TicTacToe · LoveJoy · Candlestick Night · Social Media Blocker ·
Messages Blue (blue theme) · Messages Glass (liquid glass) · Contacts Pine (green) / Contacts Iris (blue) / Contacts Calm (iOS style) · Candlestick Night (dark). The repos call them Contacts, Contacts V2, Contacts V3, Messages V2, Messages V3 and Candlestick; the owner chose these theme names on 2026-12-26 (Pine and Iris are the V1 and V2 brand colours).

The tracker gives only names for **Lobby** and **LoveJoy**, so their category and
feature summary are flagged in `needsVerification`; nothing was invented for them.

### Still open

- **Store names differ from the titles shown here.** The listings are titled
  "Candlestick Patterns & Charts", "Scaniz - QR & Barcode Scanner", "Pickup Lines
  & Flirty Messages", "Truth or Dare - Ultimate Fun", "AutoClickerPro" and
  "Vaultix Password Manager". The portfolio keeps the shorter names. Say the word
  to rename them to match the stores (slugs and URLs would stay the same).
- **Candlestick & Virtual Trading** was supplied as a bare store link. The
  listing gives the name; its launch year, feature summary and tech tags are
  flagged, and nothing beyond the name was assumed.
- **Three projects are absent from the tracker**: UnifiedClubs, Daily Hacks and
  Task Manager. Their release state is flagged. Confirm whether Daily Hacks was
  ever released. (Spill It was removed from the portfolio on 2026-12-25 at the
  owner's request.)
- **Publisher accounts** (RandomHub, Star link Apps, Bond Play Studio, Hippo Tech
  Apps) are recorded in each project's `publisher` field but are not shown on the
  site yet. Tell me if you want them surfaced.
- **Screenshots**: 21 of 36 projects have them, every live store app included —
  see section 1 above for the 15 still without.
- **Task Manager** is listed last everywhere and never highlighted (owner, 2026-12-24): it is the last entry in
  `content/projects.ts`, `featured: false`, last in the About page's picks, and no longer named in the About prose.


---

## Added 2026-11-26 (later): freelance client work and personal projects

### Evergreen Basket — freelance client, live

A multivendor quick-commerce grocery platform. Play Store and
[evergreenbasket.com](https://evergreenbasket.com) both return 200; the icon was
downloaded to `/public/apps/evergreen-basket.jpg`.

The stack is **not guessed**. It was read off the GroceryHub product page the
owner supplied, which states: React Native customer, delivery and seller apps
(Android + iOS); CodeIgniter 4 + Tailwind CSS + JavaScript for the customer
site, seller panel and admin panel; PHP 8.x; Firebase for push, auth and OTP;
Google Maps; Google Speech-to-Text; reCAPTCHA; and Razorpay / Stripe / PhonePe /
PayU / Paytm / PayPal alongside cash on delivery.

Open points:

- **The CodeCanyon template is credited only in a code comment**, not on the
  page. Say if it should be visible, or if the project should instead be
  described purely as the delivered product.
- **How much was customised versus stock** is unknown, so the copy says
  "delivered end to end" and does not claim the platform was built from scratch.
- **Launch year** and any **iOS App Store** link are still missing.
- The **five-star review** is recorded as a client sign-off in the project's
  `role` and highlights, deliberately worded so it cannot read as a Play Store
  rating. It is owner-supplied and not independently verifiable.

### Taali · તાળી — personal, **link is currently gated**

Gujarati music streaming: Next.js, a single global audio engine, Zustand state,
Firebase Auth + Firestore listener accounts, Vercel Blob / Upstash Redis
storage, admin dashboard, PWA.

> **`https://taali-three.vercel.app` answers `307` and serves a page titled
> "Sign in · Taali".** The deployed build has personal mode on, which locks every
> page behind the admin sign-in — so anyone following this link from the
> portfolio lands on a login form, not the app. Deploy a build **without**
> `TAALI_UNOFFICIAL_SAAVN` to make it public, or tell me to drop the link.

### This Portfolio — personal

Added as a project. `liveUrl` is `null` until the production domain is
confirmed, and there is no repo link because the project is not published yet.

### Counts after this batch

29 projects · 9 live on stores · 16 incoming · Selected Work shows 8.
