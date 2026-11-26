import type { EngineeringNote, NoteCategory } from "./types";

// Engineering Notes: technical articles. The body of each one is Markdown in
// content/notes/<slug>.md. They are new writing, so there are no publication
// dates. Hypothetical scenarios inside them are labelled as illustrative.
//
// The four original on-page notes were merged into the matching articles:
// performance → react-native-performance, FCM/Notifee → fcm-notifee-push-notifications,
// monetization → ad-placement-ux-revenue, store publishing → google-play-publishing.
export const notes: EngineeringNote[] = [
  // Expo & Mobile Architecture
  {
    slug: "react-native-app-architecture",
    title: "Production-Ready React Native App Architecture",
    summary:
      "Structuring a React Native codebase by feature, with clear boundaries between screens, state, services and native modules so it stays changeable after release.",
    category: "Expo & Mobile Architecture",
    tags: ["React Native", "TypeScript", "Architecture"],
    featured: true,
  },
  {
    slug: "expo-vs-react-native-cli",
    title: "Expo vs React Native CLI: Choosing the Right Setup",
    summary:
      "What Expo, development builds, prebuild and config plugins change compared with a bare React Native CLI project, and how to choose for a given app.",
    category: "Expo & Mobile Architecture",
    tags: ["Expo", "React Native CLI", "EAS"],
    featured: true,
  },

  // React Native Engineering
  {
    slug: "react-native-performance",
    title: "Optimizing React Native Performance and Rendering",
    summary:
      "Finding and fixing slow renders, JS-thread stalls and heavy startup with the New Architecture, memoization, deferred work and the right profiling tools.",
    category: "React Native Engineering",
    tags: ["React Native", "Performance", "Profiling"],
    featured: true,
  },
  {
    slug: "react-navigation-auth-deep-linking",
    title: "React Navigation, Authentication Flows and Deep Linking",
    summary:
      "Modelling signed-in and signed-out navigators, restoring sessions without flicker, and routing deep links and notification taps to the right screen.",
    category: "React Native Engineering",
    tags: ["React Navigation", "Auth", "Deep Linking"],
  },
  {
    slug: "react-native-lists-memory",
    title: "Advanced Lists, Memory Management and App Responsiveness",
    summary:
      "Keeping long, image-heavy lists smooth with FlatList tuning and FlashList, and avoiding the leaks that make apps slow down the longer they run.",
    category: "React Native Engineering",
    tags: ["FlatList", "FlashList", "Memory"],
  },

  // React.js & TypeScript
  {
    slug: "scalable-react-typescript",
    title: "Building Scalable React Applications with TypeScript",
    summary:
      "Using TypeScript to model API data, component props and state transitions so a React codebase can grow without the types turning into noise.",
    category: "React.js & TypeScript",
    tags: ["React.js", "TypeScript"],
  },
  {
    slug: "redux-toolkit-context-react-query",
    title: "Redux Toolkit vs Context API vs React Query",
    summary:
      "Separating server state from client state, and choosing between Redux Toolkit, Context and React Query for each instead of one tool for everything.",
    category: "React.js & TypeScript",
    tags: ["Redux Toolkit", "Context API", "React Query"],
    featured: true,
  },
  {
    slug: "reusable-ui-components",
    title: "Reusable UI Components and Frontend Architecture",
    summary:
      "Designing component APIs, variants and design tokens that are shared across screens and projects without becoming a rigid, over-configured kit.",
    category: "React.js & TypeScript",
    tags: ["React.js", "React Native", "Design Systems"],
  },

  // Firebase Engineering
  {
    slug: "fcm-notifee-push-notifications",
    title: "Production Push Notifications with FCM and Notifee",
    summary:
      "Delivering FCM messages in every app state, displaying them with Notifee channels and actions, and handling permissions, tokens and taps reliably.",
    category: "Firebase Engineering",
    tags: ["Firebase", "FCM", "Notifee"],
    featured: true,
  },
  {
    slug: "firebase-auth-firestore-security",
    title: "Firebase Authentication and Firestore Security",
    summary:
      "Pairing Firebase Authentication with Firestore Security Rules so that data access is enforced on the server, not trusted to the client.",
    category: "Firebase Engineering",
    tags: ["Firebase Auth", "Firestore", "Security Rules"],
  },
  {
    slug: "remote-config-feature-rollouts",
    title: "Remote Config and Safe Feature Rollouts",
    summary:
      "Using Firebase Remote Config for flags, kill switches and staged rollouts, with defaults, fetch intervals and conditions that fail safe.",
    category: "Firebase Engineering",
    tags: ["Firebase", "Remote Config", "Feature Flags"],
  },
  {
    slug: "firebase-analytics-event-tracking",
    title: "Firebase Analytics and Event Tracking Strategy",
    summary:
      "Designing an event schema, naming conventions and user properties that answer product questions, within Firebase Analytics limits and privacy rules.",
    category: "Firebase Engineering",
    tags: ["Firebase", "Analytics"],
  },
  {
    slug: "cloud-functions-serverless-workflows",
    title: "Building Serverless Workflows with Cloud Functions",
    summary:
      "Writing Firestore triggers, callable functions and scheduled jobs that are idempotent, secure and cheap to run.",
    category: "Firebase Engineering",
    tags: ["Cloud Functions", "Firestore", "App Check"],
  },

  // Mobile Ads & Monetization
  {
    slug: "admob-react-native",
    title: "Integrating Google AdMob in React Native",
    summary:
      "Setting up banner, interstitial and rewarded ads with react-native-google-mobile-ads, including consent, test ads and load/show lifecycles.",
    category: "Mobile Ads & Monetization",
    tags: ["AdMob", "React Native", "Ads"],
    featured: true,
  },
  {
    slug: "meta-ads-monetization",
    title: "Meta Ads Integration and Monetization Patterns",
    summary:
      "How Meta Audience Network fits into a React Native app, the bidding and mediation setups it is usually served through, and the trade-offs of each.",
    category: "Mobile Ads & Monetization",
    tags: ["Meta Ads", "Audience Network", "AdMob Mediation"],
  },
  {
    slug: "ad-placement-ux-revenue",
    title: "Ad Placement, User Experience and Revenue Optimization",
    summary:
      "Placing ads where they earn without hurting retention, using frequency caps, Remote Config and analytics to tune the balance.",
    category: "Mobile Ads & Monetization",
    tags: ["Ads", "UX", "Remote Config", "A/B Testing"],
  },

  // Node.js & Backend
  {
    slug: "secure-rest-apis-node-express",
    title: "Building Secure REST APIs with Node.js and Express",
    summary:
      "Structuring an Express API with validation, consistent errors, rate limiting and secure defaults for the mobile clients that call it.",
    category: "Node.js & Backend",
    tags: ["Node.js", "Express.js", "Security"],
    featured: true,
  },
  {
    slug: "jwt-auth-mobile",
    title: "JWT Authentication for Mobile Applications",
    summary:
      "Short-lived access tokens, rotating refresh tokens, secure storage on the device and a refresh flow that survives concurrent requests.",
    category: "Node.js & Backend",
    tags: ["JWT", "Express.js", "React Native"],
  },
  {
    slug: "mongodb-data-modeling-mobile",
    title: "MongoDB Data Modeling for Mobile Backends",
    summary:
      "Embedding versus referencing, indexes and pagination patterns shaped by what the mobile screens actually query.",
    category: "Node.js & Backend",
    tags: ["MongoDB", "Mongoose", "Data Modeling"],
  },

  // Production Deployment, Debugging & QA
  {
    slug: "google-play-publishing",
    title: "Publishing React Native Apps to Google Play Store",
    summary:
      "Release builds, Play App Signing, Android App Bundles, testing tracks, staged rollouts and the policy checks that block a release.",
    category: "Production Deployment, Debugging & QA",
    tags: ["Google Play", "Android", "Release"],
    featured: true,
  },
  {
    slug: "ios-app-store-release",
    title: "iOS App Store Release and Deployment Workflow",
    summary:
      "Certificates, provisioning, archives, TestFlight, privacy declarations and App Review, from a React Native project to a live App Store build.",
    category: "Production Deployment, Debugging & QA",
    tags: ["App Store", "iOS", "Xcode"],
  },
  {
    slug: "android-production-crashes",
    title: "Debugging Android Production Crashes",
    summary:
      "Reading Crashlytics and Play Console reports, symbolicating native and JavaScript stack traces, and reproducing release-only failures.",
    category: "Production Deployment, Debugging & QA",
    tags: ["Android", "Crashlytics", "Debugging"],
  },
  {
    slug: "testing-react-native",
    title: "Testing React Native Applications Effectively",
    summary:
      "A practical testing mix: unit tests for logic, React Native Testing Library for screens, and a thin layer of end-to-end flows.",
    category: "Production Deployment, Debugging & QA",
    tags: ["Jest", "Testing Library", "E2E"],
  },
  {
    slug: "maintaining-production-mobile-apps",
    title: "Building and Maintaining Production Mobile Apps",
    summary:
      "Keeping published apps healthy over time: dependency and SDK upgrades, target API requirements, monitoring, and release habits that keep regressions out.",
    category: "Production Deployment, Debugging & QA",
    tags: ["Maintenance", "Upgrades", "Monitoring"],
  },
];

export function getNote(slug: string): EngineeringNote | undefined {
  return notes.find((n) => n.slug === slug);
}

export function notesInCategory(category: NoteCategory): EngineeringNote[] {
  return notes.filter((n) => n.category === category);
}

export const featuredNotes = notes.filter((n) => n.featured);
