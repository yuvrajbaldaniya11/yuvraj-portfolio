import { site } from "@/content/site";
import { education, experience } from "@/content/experience";
import { skills } from "@/content/skills";
import { liveProjects, projects } from "@/content/projects";
import { phoneScreens } from "@/components/work/PhoneScreen";

/**
 * Question pool for the "Guess the App" quiz, built on the server from the
 * site content so every answer stays true when the content changes. The
 * client picks a few of each and shuffles the options.
 */

export type QuizScreen = { src: string; alt: string; width: number; height: number; frame?: string };

/** One app the quiz can show: a few of its screens and a family key, so near-twins are never options together. */
export type QuizApp = {
  slug: string;
  title: string;
  tagline: string;
  family: string;
  live: boolean;
  screens: QuizScreen[];
};

/** One question about the owner. `options` includes `answer`. */
export type QuizFact = { id: string; question: string; answer: string; options: string[]; note: string };

export type QuizPool = { apps: QuizApp[]; facts: QuizFact[] };

/** Contacts V1/V2/V3, Messages V2/V3 and the candlestick apps look alike: keep them apart in one question. */
function family(title: string) {
  const first = title.toLowerCase().split(/[\s—–&-]+/)[0];
  return first.startsWith("candle") ? "candle" : first;
}

const SCREENS_PER_APP = 2;

function quizApps(): QuizApp[] {
  return projects.flatMap((p) => {
    const all = phoneScreens(p);
    // Features first: onboarding screens often print the app's name.
    const features = all.filter((s) => s.kind === "feature");
    const picks = (features.length ? features : all).slice(0, SCREENS_PER_APP);
    if (!picks.length) return [];
    return [
      {
        slug: p.slug,
        title: p.title,
        tagline: p.tagline,
        family: family(p.title),
        live: p.storeStatus === "live",
        screens: picks.map(({ src, alt, width, height, frame }) => ({ src, alt, width, height, frame })),
      },
    ];
  });
}

function distinctNumbers(n: number, offsets: number[]) {
  const out = [n];
  for (const o of offsets) {
    const v = n + o;
    if (v > 0 && !out.includes(v)) out.push(v);
    if (out.length === 4) break;
  }
  return out.map(String);
}

function quizFacts(): QuizFact[] {
  const now = experience.find((e) => e.current) ?? experience[0];
  const before = experience.find((e) => e !== now);
  const firebase = skills.find((g) => g.title === "Firebase")?.items ?? [];
  const degree = education[0];
  const facts: QuizFact[] = [
    {
      id: "city",
      question: "Which city do I build apps from?",
      answer: site.city,
      options: [site.city, "Ahmedabad", "Pune", "Bengaluru"],
      note: `${site.location}, ${site.timezone}.`,
    },
    {
      id: "since",
      question: "Since which year have I been building apps professionally?",
      answer: String(site.careerStart),
      options: [site.careerStart - 3, site.careerStart - 2, site.careerStart - 1, site.careerStart].map(String),
      note: before ? `I started as a React Native developer at ${before.company} in ${before.start}.` : `Since ${site.careerStart}.`,
    },
    {
      id: "work",
      question: "Where do I work right now?",
      answer: now.company,
      options: [now.company, ...(before ? [before.company] : []), "Freelance only", "Still studying"].slice(0, 4),
      note: `${now.role} at ${now.company} since ${now.start}${before ? `, after ${before.company}` : ""}.`,
    },
    {
      id: "framework",
      question: "Which framework do I ship my mobile apps with?",
      answer: "React Native",
      options: ["React Native", "Flutter", "Kotlin Multiplatform", ".NET MAUI"],
      note: "React Native for Android and iOS, with Node.js and Firebase behind it.",
    },
    {
      id: "live",
      question: "How many of my apps are live on the stores or the web?",
      answer: String(liveProjects.length),
      options: distinctNumbers(liveProjects.length, [3, -2, 7, 5, -1]),
      note: `${liveProjects.length} live, out of ${projects.length} apps and projects on this page.`,
    },
    {
      id: "firebase",
      question: "How many Firebase services have I wired into my apps?",
      answer: String(firebase.length),
      options: distinctNumbers(firebase.length, [-3, 4, 2, -1]),
      note: `${firebase.slice(0, -1).join(", ")} and ${firebase.at(-1)}.`,
    },
    {
      id: "degree",
      question: "What did I study?",
      answer: "B.Sc. IT",
      options: ["B.Sc. IT", "B.Tech in Computer Science", "BCA", "Diploma in Mechanical"],
      note: `${degree.degree.replace(/ \(.*\)$/, "")}, ${degree.institution}, ${degree.start.slice(-4)}–${degree.end.slice(-4)}.`,
    },
  ];
  // A fact whose answer is not among its options (missing content) is dropped, never shown wrong.
  return facts.filter((f) => f.options.length === 4 && f.options.includes(f.answer));
}

export function buildQuizPool(): QuizPool {
  return { apps: quizApps(), facts: quizFacts() };
}
