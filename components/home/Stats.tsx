import { site } from "@/content/site";
import { CountUp } from "@/components/motion/CountUp";
import { Stagger } from "@/components/motion/Stagger";

/** Four-up stats band (2×2 on phones) with count-up numbers. */
export function Stats() {
  return (
    <div className="bleed-x">
      <Stagger
        as="ul"
        itemAs="li"
        step={0.09}
        y={18}
        duration={0.6}
        amount={0.3}
        once={false}
        className="rule-t rule-b grid grid-cols-2 md:grid-cols-4 [&>li+li]:border-l max-md:[&>li:nth-child(n+3)]:border-t max-md:[&>li:nth-child(3)]:border-l-0"
        itemClassName="py-7 text-center md:py-9"
      >
        {site.stats.map((s) => (
          <div key={s.label}>
            <CountUp
              value={s.value}
              from={s.value >= 1000 ? Math.floor(s.value / 100) * 100 : 0}
              pad={2}
              once={false}
              amount={0.3}
              suffix={s.suffix}
              className="block font-mono text-4xl font-semibold tracking-tight text-accent md:text-5xl"
            />
            <span className="mono-label mt-2 block text-balance uppercase leading-snug text-muted-foreground">
              {s.label}
            </span>
          </div>
        ))}
      </Stagger>
    </div>
  );
}
