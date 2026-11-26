import { Marquee } from "@/components/motion/Marquee";

const PHRASE = "Let's build apps that just work ·";

/** Full-bleed outlined text strip between main and the footer (reference, 20s loop). */
export function OutlineMarquee() {
  return (
    <Marquee decorative duration={20} className="marquee-fade rule-t select-none py-6">
      {Array.from({ length: 3 }, (_, i) => (
        <span
          key={i}
          className="text-outline-primary stretch-110 whitespace-nowrap pr-8 text-4xl font-extrabold uppercase tracking-tight md:text-6xl"
        >
          {PHRASE}
        </span>
      ))}
    </Marquee>
  );
}
