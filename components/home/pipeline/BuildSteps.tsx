import { buildSteps } from "@/content/pipeline";
import { Stagger } from "@/components/motion/Stagger";

/**
 * The six numbered steps of a build (reference: its 01–06 agent build strip).
 * An ordered list, so the sequence is conveyed without relying on the numerals.
 */
export function BuildSteps() {
  return (
    <Stagger
      as="ol"
      itemAs="li"
      step={0.06}
      y={18}
      duration={0.5}
      amount={0.12}
      className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 lg:grid-cols-3"
      itemClassName="bg-card p-6"
    >
      {buildSteps.map((step) => (
        <div key={step.n}>
          <span aria-hidden="true" className="ghost-num text-2xl font-semibold">
            {step.n}
          </span>
          <h3 className="mt-2 text-base font-bold tracking-tight">{step.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
        </div>
      ))}
    </Stagger>
  );
}
