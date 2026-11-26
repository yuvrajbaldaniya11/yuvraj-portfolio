// Single source for identity, links and contact details.
// Social URLs and the resume path live ONLY here.

import { skills } from "./skills";
import { liveProjects, projects } from "./projects";

/** Firebase services with resume or code evidence (the skills "Firebase" group). Drives the stat below. */
const firebaseServices = skills.find((g) => g.title === "Firebase")?.items.length ?? 0;

export const site = {
  name: "Yuvraj Baldaniya",
  firstName: "Yuvraj",
  lastName: "Baldaniya",
  role: "React Native Developer & Full Stack Developer",
  altRole: "Mobile App Engineer",
  location: "Surat, Gujarat, India",
  city: "Surat",
  timezone: "IST · UTC+5:30",
  timezoneShort: "UTC+5:30",
  careerStart: 2024,
  email: "ahiryuvraj888@gmail.com",

  /** Canonical origin. Override with NEXT_PUBLIC_SITE_URL at build time. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://yuvrajbaldaniya.vercel.app",

  title: "Yuvraj Baldaniya | React Native & Full Stack Developer",
  description:
    "Yuvraj Baldaniya is a React Native and Node.js developer in Surat, India, building Android and iOS apps, REST APIs and Firebase-backed products.",

  hero: {
    eyebrow: "REACT NATIVE & FULL STACK DEVELOPER · SURAT, INDIA",
    tagline: "Building mobile experiences that just work",
    description:
      "React Native and Node.js developer building polished Android and iOS applications, scalable APIs, and reliable real-world products. I focus on performance, intuitive interfaces, Firebase integrations, and end-to-end delivery.",
    meta: "SURAT · IST UTC+5:30 · EST. 2024",
  },

  /** Owner photo under /public/images. null → monogram placeholder. */
  portrait: "/images/yuvraj.jpg" as string | null,

  /**
   * Local PDF in /public. null hides every Resume CTA. The PDF must not show a
   * street address or phone number (owner rule); only publish a redacted export.
   */
  resume: "/resume/yuvrajbaldaniya.pdf" as string | null,

  /**
   * Header status pill. The reference shows "OPEN TO WORK"; that is only shown
   * here once the owner confirms it. null → pill reads "GET IN TOUCH" (mailto).
   */
  availability: null as string | null,

  /** Rotating terminal-tagline phrases (reference cycles 4). All factual. */
  taglines: [
    "Building mobile experiences that just work",
    "Shipping React Native apps to both stores",
    "Wiring Firebase into real products",
    "Designing REST APIs with Node.js",
  ],

  /**
   * Stats strip. Every value is derived from content or taken from the resume:
   * 2024 = Jabar Tech start (Apr 2024); the next two are computed from
   * content/projects.ts (apps with a confirmed store listing, then the whole
   * list); Firebase = length of the skills "Firebase" group — the resume's six
   * (Auth, FCM, Analytics, Remote Config, Firestore, Cloud Functions) plus
   * Crashlytics, which is imported in the Candlestick, Message App and QR
   * Scanner source. Nothing here is typed by hand, so the numbers cannot drift
   * from the content again.
   */
  stats: [
    { value: 2024, suffix: "", label: "Building apps since" },
    { value: liveProjects.length, suffix: "", label: "Apps live on the stores" },
    { value: projects.length, suffix: "", label: "Apps & projects" },
    { value: firebaseServices, suffix: "", label: "Firebase services integrated" },
  ],

  social: {
    // Verified to resolve on 2026-10-26.
    github: "https://github.com/yuvrajbaldaniya11",
    // Not provided by the owner yet. Leave null until a real URL is supplied.
    linkedin: null as string | null,
  },
} as const;

export type Site = typeof site;
