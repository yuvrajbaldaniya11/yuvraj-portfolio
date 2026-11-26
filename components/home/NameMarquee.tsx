import { site } from "@/content/site";
import { Marquee } from "@/components/motion/Marquee";

/**
 * Name + role strip directly under the hero (reference: the repeating
 * "name — role —" band). Decorative: the same words are already the page h1
 * and hero eyebrow, so it is hidden from assistive tech to avoid repeating
 * them.
 */
export function NameMarquee() {
  const phrase = `${site.name} — ${site.role} —`;
  return (
    <Marquee decorative duration={26} className="bleed-x marquee-fade rule-t rule-b select-none bg-card/40 py-4">
      {Array.from({ length: 2 }, (_, i) => (
        <span
          key={i}
          className="mono-label whitespace-nowrap pr-10 uppercase !text-[0.8rem] tracking-[0.18em] text-muted-foreground md:!text-sm"
        >
          {phrase}
        </span>
      ))}
    </Marquee>
  );
}
