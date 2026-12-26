import { getImageProps } from "next/image";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { site } from "@/content/site";
import { experience } from "@/content/experience";
import { liveProjects, projects } from "@/content/projects";
import { coreStack } from "@/content/skills";
import { AppDash, type DashProfile } from "./games/AppDash";
import type { DashApp } from "./games/dash-engine";

const now = experience.find((e) => e.current) ?? experience[0];

const PROFILE: DashProfile = {
  name: site.name,
  role: "React Native developer",
  portrait: site.portrait,
  company: now.company,
  city: site.city,
  since: site.careerStart,
  liveCount: liveProjects.length,
  appCount: projects.length,
  stack: coreStack.slice(0, 6),
};

/** Every app with a logo, as small optimised icons the game draws and the shelf shows. */
const APPS: DashApp[] = projects.flatMap((p) =>
  p.icon
    ? [{ slug: p.slug, title: p.title, icon: getImageProps({ src: p.icon, alt: "", width: 40, height: 40 }).props.src }]
    : [],
);

/** 09 Fun & Games: App Dash, an endless runner in a landscape phone that collects the owner's apps. */
export function FunAndGames() {
  return (
    <section id="games" aria-labelledby="games-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={9}
          title="Fun & Games"
          titleId="games-title"
          subtitle="A short break: jump the bugs and collect the apps I've built"
        />
        <Reveal y={20}>
          <AppDash apps={APPS} profile={PROFILE} />
        </Reveal>
      </div>
    </section>
  );
}
