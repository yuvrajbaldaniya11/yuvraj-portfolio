import { skills } from "./skills";

/**
 * "How I ship" — the deep-dive section (home #pipeline).
 *
 * The reference portfolio devotes its first section to the author's specialism
 * and explains it in depth: capability cards, a flow diagram of the real
 * pipeline, and numbered build steps. This is the same shape, filled with the
 * owner's actual specialism: taking a React Native app from a design file to a
 * signed release on both stores.
 *
 * SOURCES — every claim here is already backed elsewhere in content/:
 *  - the owner resume (Avatari Infotech + Jabar Tech bullets, content/experience.ts)
 *  - app source code (content/projects.ts highlights: Scaniz, Candlestick, Message App)
 *  - the capability brief (content/skills.ts)
 * Nothing is invented. No download counts, ratings, uptime figures or team
 * sizes appear, because none of those are confirmed for this owner.
 */

/** Firebase services with resume or code evidence. Keeps the card honest if skills.ts changes. */
const firebaseServices = skills.find((g) => g.title === "Firebase")?.items ?? [];

/** Total labels across every skills group — the "N tools" badge. */
export const toolCount = skills.reduce((n, g) => n + g.items.length, 0);

export type PipelineCard = {
  /** Mono kicker above the title. */
  kicker: string;
  title: string;
  body: string;
  /** Short proof chips: technologies actually used for this capability. */
  chips: string[];
};

export const pipelineCards: PipelineCard[] = [
  {
    kicker: "One codebase",
    title: "Android, iOS and web from one React Native build",
    body: "Screens, navigation and shared component systems written once and released to both stores, with web where the product needs it. Layouts are built responsive from the start rather than retrofitted.",
    chips: ["React Native", "Expo", "React Navigation", "TypeScript"],
  },
  {
    kicker: "Firebase",
    title: `${firebaseServices.length} Firebase services wired end to end`,
    body: "Sign-in, data, messaging and measurement connected to the app rather than bolted on: auth flows, Firestore models, push delivery, event tracking and crash reporting that actually reaches a dashboard.",
    chips: firebaseServices,
  },
  {
    kicker: "Revenue",
    title: "Monetization that does not break the experience",
    body: "AdMob and Meta Ads placed where they earn without interrupting the task in hand, with the ad lifecycle managed per screen and performance read back from analytics.",
    chips: ["Google AdMob", "Meta Ads", "Ad placement architecture", "Ad performance analytics"],
  },
  {
    kicker: "Native",
    title: "Device features and third-party SDKs, connected properly",
    body: "Camera pipelines, maps, notifications, file and media handling and payment gateways integrated into React Native, including the native-side configuration each one needs.",
    chips: ["Push notifications (Notifee)", "Google Maps", "Camera", "Payment gateways (Razorpay)"],
  },
  {
    kicker: "Data",
    title: "Typed state and REST APIs built for mobile clients",
    body: "Predictable state with Redux Toolkit, Context and React Query on the client; Node.js and Express APIs with Mongoose models and JWT auth on the server when a project needs its own backend.",
    chips: ["Redux Toolkit", "React Query", "Node.js", "Express.js", "MongoDB", "JWT authentication"],
  },
  {
    kicker: "Release",
    title: "Signed releases, then kept healthy",
    body: "Release builds, signing and store submission for Google Play and the App Store, followed by production debugging and performance profiling against real crash and analytics data.",
    chips: ["Google Play publishing", "App Store publishing", "Release builds & signing", "Production debugging"],
  },
];

export type FlowNode = {
  id: string;
  label: string;
  /** Rendered in the node under the label. */
  detail?: string;
  /** Column in the diagram: the pipeline runs left to right in three stages. */
  stage: 0 | 1 | 2 | 3 | 4;
  /** Accent nodes are the stages the owner owns end to end. */
  accent?: boolean;
};

/**
 * Release pipeline, mirroring the reference's flow diagram. Read left to right:
 * design in, signed release out, telemetry feeding the next iteration.
 */
export const flowNodes: FlowNode[] = [
  { id: "design", label: "Design handoff", detail: "Figma", stage: 0 },
  { id: "build", label: "Build the screens", detail: "React Native", stage: 1, accent: true },
  { id: "state", label: "Wire the data", detail: "Redux Toolkit · REST", stage: 2 },
  { id: "services", label: "Add the services", detail: "Firebase · Ads · Maps", stage: 2, accent: true },
  { id: "qa", label: "Profile and test", detail: "Android Studio · Xcode", stage: 3 },
  { id: "ship", label: "Sign and ship", detail: "Play · App Store", stage: 4, accent: true },
];

export const flowCaption =
  "React Native CLI or an Expo development build, depending on the native modules the app needs. Analytics and Crashlytics report back from production, and Remote Config changes behaviour without waiting for a store review.";

export type BuildStep = { n: string; title: string; body: string };

/** The reference numbers its build steps 01–06; these are the owner's real six. */
export const buildSteps: BuildStep[] = [
  {
    n: "01",
    title: "Read the design",
    body: "Go through the UI/UX files screen by screen, agree the states that are missing — empty, loading, error, offline — and settle the navigation map before any code is written.",
  },
  {
    n: "02",
    title: "Build the screens",
    body: "Reusable, typed components assembled into screens that hold up on small phones and large tablets, with navigation wired as the structure appears.",
  },
  {
    n: "03",
    title: "Wire the data",
    body: "Connect REST endpoints or Firestore, model the client state, and handle the failure paths — expired tokens, no network, partial responses — as first-class cases.",
  },
  {
    n: "04",
    title: "Add the services",
    body: "Authentication, push notifications, analytics, remote config, crash reporting, maps, payments and ads, each configured on the native side as well as in JavaScript.",
  },
  {
    n: "05",
    title: "Profile and test",
    body: "Walk the real device builds, profile slow renders and startup, check both platforms against the design, and fix what the profiler finds rather than what looks slow.",
  },
  {
    n: "06",
    title: "Sign and ship",
    body: "Produce the signed release builds, submit to Google Play and the App Store, then watch crash-free sessions and analytics after rollout and patch what the data shows.",
  },
];
