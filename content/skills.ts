import type { SkillGroup } from "./types";

// Source: owner resume, the owner's capability brief (2026-10-27) and the app
// codebases. No proficiency levels by design. Each label appears once across
// all groups. Item labels double as keys for the capability tiles
// (components/home/capabilities/tech.ts), so keep "Git" and "GitHub" etc. as-is.
//
// Firebase: only services imported in the owner's app source. Crashlytics is
// imported in Candlestick, Message App and QR Scanner (Scaniz). Cloud Storage
// and Performance Monitoring have no code evidence, so they are not listed.
// Ads: AdMob and Meta Ads come from the resume. No mediation, subscription or
// in-app purchase SDK appears in the owner's code, so none is claimed.
// AI Tools: the owner's top five (2026-10-28). Claude Code, Claude, Cursor and
// Google Antigravity are installed on the owner's machine. ChatGPT is unconfirmed.
export const skills: SkillGroup[] = [
  {
    title: "Mobile",
    description: "Production Android and iOS apps, from the first screen to the store release.",
    items: [
      "React Native",
      "Expo & development builds",
      "React Native CLI",
      "JavaScript",
      "TypeScript",
      "Android & iOS",
      "React Navigation",
      "Mobile UI architecture",
      "Responsive layouts",
      "Performance optimization",
    ],
  },
  {
    title: "Frontend",
    description: "React interfaces built from typed, reusable components and predictable state.",
    items: [
      "React.js",
      "React Hooks",
      "Component architecture",
      "Reusable component systems",
      "Redux Toolkit",
      "Context API",
      "React Query",
      "REST API integration",
    ],
  },
  {
    title: "Firebase",
    description: "The Firebase services real mobile products depend on, wired end to end.",
    items: [
      "Authentication",
      "Cloud Firestore",
      "Cloud Messaging (FCM)",
      "Analytics",
      "Remote Config",
      "Cloud Functions",
      "Crashlytics",
    ],
  },
  {
    title: "Ads & Monetization",
    description: "In-app advertising that earns without breaking the experience.",
    items: [
      "Google AdMob",
      "Meta Ads",
      "Ad placement architecture",
      "Ad lifecycle management",
      "Ad performance analytics",
      "Monetization optimization",
      "Ad UX balance",
    ],
  },
  {
    title: "Backend",
    description: "REST APIs and data models designed for mobile clients.",
    items: [
      "Node.js",
      "Express.js",
      "MongoDB",
      "RESTful APIs",
      "JWT authentication",
      "API error handling",
      "Server-side architecture",
    ],
  },
  {
    title: "Native Integrations",
    description: "Device features and third-party SDKs connected to React Native.",
    items: [
      "Push notifications (Notifee)",
      "Google Maps",
      "Camera",
      "Image & PDF handling",
      "File uploads",
      "Local storage",
      "Payment gateways (Razorpay)",
    ],
  },
  {
    title: "Release & Maintenance",
    description: "Shipping signed releases and keeping published apps healthy.",
    items: [
      "Google Play publishing",
      "App Store publishing",
      "Release builds & signing",
      "Production debugging",
      "Performance profiling",
      "Android Studio",
      "Xcode",
      "Git",
      "GitHub",
      "GitLab",
      "Postman",
      "Figma",
    ],
  },
  {
    title: "AI Tools",
    description: "AI assistants I use every day to plan, write, review and debug code.",
    items: ["Claude Code", "Cursor", "ChatGPT", "Claude", "Google Antigravity"],
  },
];

/** Compact list used in hero-adjacent and About summaries. */
export const coreStack = [
  "React Native",
  "Expo",
  "TypeScript",
  "React.js",
  "Node.js",
  "Express.js",
  "MongoDB",
  "Firebase",
  "Redux Toolkit",
];
