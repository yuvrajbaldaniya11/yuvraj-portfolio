import { skills } from "@/content/skills";
import type { TechIconKey } from "./tech-icons";

/**
 * `label` is the exact item or group title in content/skills.ts (also the
 * tile's accessible name and the memory-game face name); `short` is the
 * caption shown on the tile when the skills label is a longer phrase.
 */
export type Tech = { label: string; short?: string; icon: TechIconKey };

// Technologies with a Simple Icons brand mark, in display order (grouped by
// stack: mobile/frontend, backend + Firebase, integrations + ads, release tools).
// Labels must match content/skills.ts; anything not listed there is filtered
// out. 24 tiles divide evenly into the 3 / 4 / 6 / 8 column grids.
const CANDIDATES: Tech[] = [
  { label: "React Native", icon: "react" },
  { label: "Expo & development builds", short: "Expo", icon: "expo" },
  { label: "TypeScript", icon: "typescript" },
  { label: "JavaScript", icon: "javascript" },
  { label: "React.js", icon: "react" },
  { label: "Redux Toolkit", icon: "redux" },
  { label: "React Query", icon: "reactQuery" },
  { label: "Node.js", icon: "nodejs" },
  { label: "Express.js", icon: "express" },
  { label: "MongoDB", icon: "mongodb" },
  { label: "Firebase", icon: "firebase" },
  { label: "Google Maps", icon: "googleMaps" },
  { label: "Payment gateways (Razorpay)", short: "Razorpay", icon: "razorpay" },
  { label: "Google AdMob", short: "AdMob", icon: "googleAdmob" },
  { label: "Meta Ads", icon: "meta" },
  { label: "Google Play publishing", short: "Google Play", icon: "googlePlay" },
  { label: "App Store publishing", short: "App Store", icon: "appStore" },
  { label: "Android Studio", icon: "androidStudio" },
  { label: "Xcode", icon: "xcode" },
  { label: "Git", icon: "git" },
  { label: "GitHub", icon: "github" },
  { label: "GitLab", icon: "gitlab" },
  { label: "Postman", icon: "postman" },
  { label: "Figma", icon: "figma" },
];

const KNOWN = new Set(skills.flatMap((g) => [g.title, ...g.items]));

/** Capability tiles, in display order. */
export const TECH_TILES: Tech[] = CANDIDATES.filter((t) => KNOWN.has(t.label));

/** Eight faces for the memory game (pairs), by label: React.js shares React Native's mark. */
const FACE_LABELS = ["React Native", "TypeScript", "JavaScript", "Node.js", "MongoDB", "Firebase", "Redux Toolkit", "Git"];
export const GAME_FACES: Tech[] = FACE_LABELS.flatMap((label) => TECH_TILES.filter((t) => t.label === label));
