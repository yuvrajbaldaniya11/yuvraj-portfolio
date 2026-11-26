import type { EducationItem, ExperienceItem } from "./types";

// Source: owner resume (yuvrajbaldaniya.pdf). Reverse chronological.
export const experience: ExperienceItem[] = [
  {
    role: "React Native Developer",
    company: "Avatari Infotech",
    location: "Surat, Gujarat",
    start: "July 2025",
    end: "Present",
    startISO: "2025-07",
    endISO: null,
    current: true,
    summary:
      "Building and publishing Android, iOS and web applications with React Native across an in-house app portfolio and client work.",
    points: [
      "Developed and published Android, iOS, and web applications using React Native.",
      "Worked on WorldClock, MoneyTracker, Message App, Auto Clicker, DocScanner and other application products.",
      "Delivered the client project UnifiedClubs across UI/UX integration, development and store deployment.",
      "Integrated Firebase push notifications, Authentication, Analytics, Remote Config, Firestore and Cloud Functions.",
      "Worked on app monetization with AdMob and Meta Ads, plus product maintenance and cross-team integrations.",
    ],
    tags: ["React Native", "Firebase", "AdMob", "Meta Ads", "App Store", "Google Play"],
  },
  {
    role: "React Native Developer",
    company: "Jabar Tech",
    location: "Surat, Gujarat",
    start: "April 2024",
    end: "May 2025",
    startISO: "2024-04",
    endISO: "2025-05",
    current: false,
    summary:
      "Cross-platform mobile development with a focus on API integration, notifications and release readiness.",
    points: [
      "Built reusable cross-platform mobile interfaces and REST API integrations.",
      "Integrated Firebase, maps, payment services (including Razorpay), FCM and notifications.",
      "Focused on debugging, performance tuning, state management, release preparation and app-store deployment.",
    ],
    tags: ["React Native", "REST APIs", "Firebase", "FCM", "Notifee", "Google Maps", "Razorpay"],
  },
];

export const education: EducationItem[] = [
  {
    degree: "Bachelor of Science in Information Technology (B.Sc. IT)",
    institution: "Bhagwan Mahavir University (BMU), Surat",
    start: "August 2021",
    end: "April 2024",
    startISO: "2021-08",
    endISO: "2024-04",
    summary:
      "Software development, databases, networking and IT project management, with a strong grounding in programming and problem solving.",
  },
];
