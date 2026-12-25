# Yuvraj Baldaniya — Portfolio

This is the personal portfolio of Yuvraj Baldaniya, a React Native and full-stack developer in Surat, India.

Its design and motion follow https://mhabir.dev/; the home page's section architecture and feature set follow
https://gowthamdev.vercel.app/. **Only structure was taken from either.** All content belongs to the owner, and
`tests/content.spec.ts` fails the build if a string belonging to one of those sites' owners ever renders here.

Stack:
- Next.js 16 (App Router, Turbopack, Cache Components)
- React 19
- Tailwind CSS v4
- Motion
- TypeScript

## Run

```bash
npm install
npm run dev            # http://localhost:3000
npm run build          # production build
npm start              # serve the build
```

## Checks

```bash
npm run lint
npm run typecheck
npm run check:notes             # validates every content/notes/*.md article
npm run fetch:icons             # downloads app icons from the store links in content/projects.ts
npx playwright install chrome   # first time only
npm run test:e2e                # builds into .next-e2e and serves on :3300
```

`next build` currently stops once with a Next.js security advisory and succeeds on retry, which can kill the Playwright
`webServer` before the suite starts. If that happens, start the server by hand first — `reuseExistingServer` then skips
Playwright's own build:

```bash
NEXT_DIST_DIR=.next-e2e npm run build          # retry if it stops on the advisory
NEXT_DIST_DIR=.next-e2e npm run start -- -p 3300 &
npx playwright test
```

## Editing content

All personal content is in `content/`. Components only read from there.

| File | Contents |
|---|---|
| `content/site.ts` | Name, role, email, location, hero text, taglines, stats, social links, resume path, portrait, availability pill |
| `content/experience.ts` | Jobs and education |
| `content/projects.ts` | 35 apps and projects: store links, publisher, release state (`storeStatus`), icons, tags, `needsVerification` flags |
| `content/skills.ts` | Skill groups (the Firebase group drives the Firebase stat, and the total drives the "N tools in daily use" badge) |
| `content/pipeline.ts` | The "How I Ship" section: capability cards, the release-flow nodes and the six build steps |
| `content/notes.ts` | Engineering Notes metadata: title, summary, category, tags, `featured` (shown in the home carousel) |
| `content/notes/<slug>.md` | Article bodies. The supported Markdown and the required sections are in `content/notes/README.md` |
| `content/screens.ts` | Captured app screens per project (onboarding and features), shown in the home app previews, the work cards and the case studies |
| `public/apps/` | App icons: downloaded from the store listings by `npm run fetch:icons`, or taken from the app's repo |
| `public/projects/<slug>/` | App screens (720px WebP) |
| `public/resume/yuvrajbaldaniya.pdf` | Resume download (redacted; no address or phone) |

To add an article:
1. Add an entry to `content/notes.ts`.
2. Write `content/notes/<slug>.md`.
3. Run `npm run check:notes`.

The route, the sitemap entry, the category filter and the prev/next links are generated from those two files.

After changing the name font or the name itself, run `npm run gen:name` to regenerate the handwritten-name paths.

What the owner still needs to supply is listed in [docs/CONTENT_TODO.md](docs/CONTENT_TODO.md).

## Structure

| Path | What's there |
|---|---|
| `app/` | Routes: `/`, `/works`, `/works/[slug]`, `/notes`, `/notes/[slug]`, `/about`, `/experience`, `/contact`, `/privacy`, plus the 404 page, sitemap, robots, OG images and icons. `app/actions/contact.ts` is the contact-form server action. Design tokens are in `app/globals.css`. |
| `components/home/` | Homepage sections |
| `components/work/` | Project cards, grid, details modal, case study |
| `components/notes/`, `lib/markdown/` | Notes index and filter, article view, table of contents, copy button. The small server-side Markdown parser uses `sugar-high` for highlighting |
| `components/motion/` | Reusable motion primitives |
| `components/layout/`, `components/theme/`, `components/ui/` | Shell, theme and palette, shared UI |
| `proxy.ts` | Returns a real 404 for unknown `/works/<slug>` and `/notes/<slug>` |
| `tests/` | Playwright E2E suite |
| `docs/` | Reference audit, QA report, screenshots, component notes |

## Deploy (Vercel)

1. Push the project to a Git repository and import it in Vercel. The framework preset is Next.js and no extra settings are needed.
2. Set `NEXT_PUBLIC_SITE_URL` to the production origin, for example `https://yuvraj.dev`. Canonical URLs, Open Graph, the sitemap and robots.txt use it.
3. Optional, to make the contact form deliver: set `RESEND_API_KEY` (and `CONTACT_FROM_EMAIL` once a sending domain is
   verified). Without a key the form tells the visitor it is not wired up and offers a prefilled `mailto:` instead — it
   never silently drops a message. See [docs/CONTENT_TODO.md](docs/CONTENT_TODO.md).
4. Deploy. Check `/`, `/works`, `/sitemap.xml` and a missing URL such as `/works/nope`, which should return 404.

Any Node host also works: run `npm run build && npm start`.

## Docs

- [docs/QA_REPORT.md](docs/QA_REPORT.md): test, Lighthouse and fix status, and the differences from the reference
- [docs/reference-audit/](docs/reference-audit/): reference audit, design tokens, interaction inventory, reference screenshots
- [docs/final-screenshots/](docs/final-screenshots/): final homepage screenshots and side-by-sides
- [docs/COMPONENTS.md](docs/COMPONENTS.md): component notes
