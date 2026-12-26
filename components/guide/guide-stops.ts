import { site } from "@/content/site";
import { experience } from "@/content/experience";
import { skills } from "@/content/skills";
import { liveProjects, projects } from "@/content/projects";
import { notes } from "@/content/notes";

/**
 * Byte's guided tour of the home page: one stop per section, written from the
 * site content so the facts stay true. "Live" lines are either plain text
 * (built here) or computed in the browser (the time in Surat, time at the
 * current job, the reader's App Dash best).
 */

export type LiveFact =
  | { kind: "text"; text: string }
  | { kind: "clock" }
  | { kind: "tenure"; since: string; company: string }
  | { kind: "best" };

export type GuideStop = {
  /** The section's element id on the home page. */
  id: string;
  message: string;
  live: LiveFact[];
  /** The last stop ends with this call to action instead of "Next". */
  cta?: { label: string; target: string };
};

const now = experience.find((e) => e.current) ?? experience[0];
const before = experience.find((e) => e !== now);
const firebase = skills.find((g) => g.title === "Firebase")?.items.length ?? 0;
const live = liveProjects.map((p) => p.title);

export const GUIDE_NAME = "Byte";

export function buildGuideStops(): GuideStop[] {
  return [
    {
      id: "hero",
      message: `This is my boss, ${site.firstName}: a React Native and full stack developer in ${site.city}. He builds the apps, the APIs behind them and ships them to the stores.`,
      live: [{ kind: "clock" }],
    },
    {
      id: "pipeline",
      message: "This is how he ships: from the first screen to a signed release on Google Play and the App Store.",
      live: [{ kind: "text", text: `Building apps since ${site.careerStart}.` }],
    },
    {
      id: "projects",
      message: "Every app he's built, on real phone screens. Swipe the phones or pick one from the dock to see it.",
      live: [{ kind: "text", text: `${projects.length} apps and projects here, ${liveProjects.length} of them live.` }],
    },
    {
      id: "apps",
      message: "These are live on the stores right now. Tap any card to open its listing.",
      live: [{ kind: "text", text: `On the stores: ${live.slice(0, 4).join(", ")}${live.length > 4 ? ` and ${live.length - 4} more` : ""}.` }],
    },
    {
      id: "skills",
      message: "His toolbox: React Native and Expo up front, Node.js and Firebase behind, plus ads and release tooling.",
      live: [{ kind: "text", text: `${firebase} Firebase services wired into real apps.` }],
    },
    {
      id: "experience",
      message: `${before ? `He started at ${before.company} in ${before.start}` : `He started in ${site.careerStart}`} and now builds the app portfolio at ${now.company}.`,
      live: [{ kind: "tenure", since: now.startISO, company: now.company }],
    },
    {
      id: "notes",
      message: "He writes down what he learns, so the next app goes faster. Good reads if you build with React Native.",
      live: [{ kind: "text", text: `${notes.length} engineering notes, from app architecture to store releases.` }],
    },
    {
      id: "games",
      message: "Break time! That little runner is my cousin. Jump the bugs and collect his apps.",
      live: [{ kind: "best" }],
    },
    {
      id: "contact",
      message: `My boss ${site.firstName} builds apps that just work, and he ships them. Hire him before someone else does!`,
      live: [{ kind: "clock" }],
      cta: { label: "Send him a message", target: "contact" },
    },
  ];
}
