// Shared content types. Every page renders from these data files, so copy,
// links and media can be updated without touching layout code.

export type ProjectCategory =
  | "Client"
  | "Productivity"
  | "Utility"
  | "Finance"
  | "Game"
  | "Communication"
  | "Entertainment"
  | "Lifestyle"
  | "Media"
  | "Security"
  | "Full Stack"
  /** Neutral fallback: a published app whose category the owner has not confirmed. */
  | "Mobile App"
  | "Website";

export type ProjectLink = {
  label: string;
  href: string;
};

/**
 * One captured app screen under /public/projects/<slug>/ (720px wide WebP).
 * Captured from the running app (web build at iPhone size, or a device for the
 * native-only builds) or, when `screenshotSource` is "design", exported from
 * the app's own design file.
 */
export type AppScreen = {
  src: string;
  /** What the screen shows, in plain words. Used as the image's alt text. */
  alt: string;
  /** First-run screens (onboarding, login, setup) versus the app itself. */
  kind: "onboarding" | "feature";
  width: number;
  height: number;
  /**
   * "none" for store-listing art that already draws its own device and
   * caption: shown at its own ratio as a rounded card, without a phone frame.
   * "browser" for a web page (a storefront or admin panel): shown in a browser
   * frame in its own strip, never in the phone previews. Default "phone".
   */
  frame?: "phone" | "none" | "browser";
  /**
   * Strip the screen is listed under on the case study, for a project with
   * several apps or panels ("Delivery partner app", "Admin panel"). Without
   * it, screens are split into Onboarding and Features.
   */
  group?: string;
};

export type Project = {
  slug: string;
  title: string;
  /** One-line descriptor shown under the title on cards. */
  tagline: string;
  category: ProjectCategory;
  /** Where the work happened. */
  context: "Avatari Infotech" | "Avatari Infotech · Client" | "Freelance · Client" | "Personal";
  /**
   * Store release state, from the owner's app tracker.
   *  "live"     — released; at least one confirmed URL in `storeUrls`.
   *  "incoming" — not released yet. Never shown as a shipped product.
   *  null       — not a store app (a client delivery or a repo project), so
   *               neither label applies.
   */
  storeStatus: "live" | "incoming" | null;
  /** Store publisher account the app ships under. null when not applicable. */
  publisher: string | null;
  featured: boolean;
  /** Release / work year. null until confirmed by the owner. */
  year: number | null;
  /** Short, factual summary. Only claims backed by the resume or source code. */
  verifiedDescription: string;
  role: string;
  highlights: string[];
  /** Tech tags. Only technologies confirmed by the resume or the project's source. */
  tags: string[];
  /** Cover image under /public/projects. null → typographic cover is generated. */
  image: string | null;
  /**
   * Square app icon under /public/apps (512×512 PNG, as the store listing
   * serves it). Shown on the home "App Portfolio" shelf and the case study.
   * null → a two-letter monogram is generated instead.
   */
  icon: string | null;
  /** Onboarding first, then features. Empty → no screens are shown. */
  screenshots: AppScreen[];
  /**
   * Where `screenshots` come from. "design" means the app's design file, not
   * the built app; "store" means the app's published store listing. Either is
   * labelled as such wherever the screens are shown. Default "app".
   */
  screenshotSource?: "app" | "design" | "store";
  /** Where the screens come from, in a sentence, when the source alone does not say it (mixed sources). */
  screenshotNote?: string;
  /** Background of the app's preview panel: a dark tone of the app's own brand colour. */
  tint?: string;
  /** Shown in the home "App previews" stack (needs at least three screenshots). */
  showcase?: boolean;
  /**
   * Which three `screenshots` (by index) the fanned preview shows: left, centre
   * (the hero, drawn on top) and right. Default: first onboarding screen, then
   * the first two feature screens.
   */
  previewScreens?: [number, number, number];
  liveUrl: string | null;
  storeUrls: { playStore: string | null; appStore: string | null };
  repoUrls: ProjectLink[];
  /** Fields the owner still needs to confirm before they can be shown as fact. */
  needsVerification: string[];
};

export type ExperienceItem = {
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  /** ISO-ish for sorting and <time> elements. */
  startISO: string;
  endISO: string | null;
  current: boolean;
  summary: string;
  points: string[];
  tags: string[];
};

export type EducationItem = {
  degree: string;
  institution: string;
  start: string;
  end: string;
  startISO: string;
  endISO: string;
  summary: string;
};

export type SkillGroup = {
  title: string;
  /** One-line summary shown with the group. */
  description: string;
  items: string[];
};

export const NOTE_CATEGORIES = [
  "React Native Engineering",
  "Expo & Mobile Architecture",
  "React.js & TypeScript",
  "Firebase Engineering",
  "Mobile Ads & Monetization",
  "Node.js & Backend",
  "Production Deployment, Debugging & QA",
] as const;

export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

/**
 * A technical article. Metadata lives in content/notes.ts; the body is
 * Markdown in content/notes/<slug>.md (supported syntax: content/notes/README.md).
 * No dates: these are new articles, not previously published work.
 */
export type EngineeringNote = {
  slug: string;
  title: string;
  /** One or two sentences: what the article explains. */
  summary: string;
  category: NoteCategory;
  /** Technology tags, 2–5. */
  tags: string[];
  /** Shown in the home carousel. */
  featured?: boolean;
};
