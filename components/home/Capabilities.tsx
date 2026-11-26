import { skills } from "@/content/skills";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CapabilityTiles } from "./capabilities/CapabilityTiles";
import { SkillMap } from "./capabilities/SkillMap";

/** 05 Capabilities: brand icon tiles + skill-group mind map (rail tree on phones). */
export function Capabilities() {
  return (
    <section id="skills" aria-labelledby="skills-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={5}
          title="Capabilities"
          titleId="skills-title"
          subtitle="The tools and services I use to build, ship and maintain mobile apps and their backends"
        />
        <CapabilityTiles />
        <SkillMap groups={skills} title="REACT NATIVE" subtitle="& FULL STACK" />
      </div>
    </section>
  );
}
