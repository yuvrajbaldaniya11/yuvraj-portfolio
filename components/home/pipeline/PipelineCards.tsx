import { pipelineCards } from "@/content/pipeline";
import { Stagger } from "@/components/motion/Stagger";
import { TechChip } from "@/components/ui/TechChip";

/**
 * Capability cards for the #pipeline deep dive (reference: the six feature
 * cards under its lead section). Three columns at lg, two at md, one on phones.
 */
export function PipelineCards() {
  return (
    <Stagger
      as="ul"
      itemAs="li"
      step={0.07}
      y={20}
      duration={0.55}
      amount={0.15}
      className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
      itemClassName="h-full"
    >
      {pipelineCards.map((card) => (
        <article
          key={card.title}
          className="group flex h-full flex-col rounded-lg border border-border bg-card p-6 transition-colors duration-200 hover:border-primary/50"
        >
          <p className="mono-label uppercase text-accent">{card.kicker}</p>
          <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight stretch-106">{card.title}</h3>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{card.body}</p>
          <ul className="mt-5 flex flex-wrap gap-1.5">
            {card.chips.map((chip) => (
              <TechChip key={chip} as="li">
                {chip}
              </TechChip>
            ))}
          </ul>
        </article>
      ))}
    </Stagger>
  );
}
