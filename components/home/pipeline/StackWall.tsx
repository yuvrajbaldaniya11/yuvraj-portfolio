import { toolCount } from "@/content/pipeline";
import { TECH_TILES } from "@/components/home/capabilities/tech";
import { TechIcon } from "@/components/home/capabilities/TechIcon";
import { Reveal } from "@/components/motion/Reveal";

/**
 * Brand-mark wall for the stack (reference: its model-logo wall). Marks come
 * from the same registry as the #skills tiles, so the wall can only ever show
 * technologies that content/skills.ts actually lists.
 *
 * The count badge is derived from skills.ts, never typed by hand.
 */
export function StackWall() {
  return (
    <Reveal y={20} duration={0.6} amount={0.1}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h3 className="text-xl font-extrabold tracking-tight stretch-108 md:text-2xl">
            One stack, every layer of the app
          </h3>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            The marks below are the tools with a place in a shipped build — client, backend, services,
            monetization and release — not a wish list.
          </p>
        </div>
        <p className="mono-label shrink-0 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 text-accent">
          {toolCount} tools in daily use
        </p>
      </div>

      <ul className="stack-grid mt-7 grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {TECH_TILES.map((tech) => (
          <li key={tech.label} className="stack-cell">
            <TechIcon icon={tech.icon} className="size-4 shrink-0" />
            <span className="mono-label truncate !text-[0.68rem] leading-none">{tech.short ?? tech.label}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
