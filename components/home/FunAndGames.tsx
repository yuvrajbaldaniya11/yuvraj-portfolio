import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";
import { GAME_FACES } from "./capabilities/tech";
import { TechIcon } from "./capabilities/TechIcon";
import { MemoryGame, type MemoryFace } from "./games/MemoryGame";

const FACES: MemoryFace[] = GAME_FACES.map((f) => ({
  label: f.label,
  icon: <TechIcon icon={f.icon} className="size-1/2" />,
}));

/** 09 Fun & Games: memory flip cards with tech-stack faces. */
export function FunAndGames() {
  return (
    <section id="games" aria-labelledby="games-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={9}
          title="Fun & Games"
          titleId="games-title"
          subtitle="A short break: match the pairs from my everyday stack"
        />
        <Reveal y={20}>
          <MemoryGame faces={FACES} />
        </Reveal>
      </div>
    </section>
  );
}
