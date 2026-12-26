import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { site } from "@/content/site";
import { experience } from "@/content/experience";
import { liveProjects, projects } from "@/content/projects";
import { coreStack } from "@/content/skills";
import { AppQuiz, type QuizProfile } from "./games/AppQuiz";
import { buildQuizPool } from "./games/quiz-data";

const now = experience.find((e) => e.current) ?? experience[0];

const PROFILE: QuizProfile = {
  name: site.name,
  firstName: site.firstName,
  role: site.role,
  portrait: site.portrait,
  company: now.company,
  city: site.city,
  since: site.careerStart,
  liveCount: liveProjects.length,
  appCount: projects.length,
  stack: coreStack.slice(0, 6),
};

/** 09 Fun & Games: "Guess the App", a phone-sized quiz on the owner's apps and profile. */
export function FunAndGames() {
  return (
    <section id="games" aria-labelledby="games-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={9}
          title="Fun & Games"
          titleId="games-title"
          subtitle="A short break: guess my apps from their screens and see how well you know me"
        />
        <Reveal y={20}>
          <AppQuiz pool={buildQuizPool()} profile={PROFILE} />
        </Reveal>
      </div>
    </section>
  );
}
