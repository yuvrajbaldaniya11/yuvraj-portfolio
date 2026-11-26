"use client";

import { Fragment, useRef } from "react";
import { Atom, Braces, Database, Flame, Layers, Rocket, Route, Server, Smartphone, Code2, type LucideIcon } from "lucide-react";
import { coreStack } from "@/content/skills";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/motion/Marquee";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";
import { ScrollLink } from "./hero/ScrollLink";

/** Icon micro-loop (S03), styled in home.css: chip quarter turn, part pulses, orbit ring, rise. */
type Loop = "quarter" | "boxes" | "cloud" | "orbit" | "rise";

const ICONS: Record<string, { Icon: LucideIcon; loop: Loop }> = {
  "React Native": { Icon: Smartphone, loop: "orbit" },
  Expo: { Icon: Rocket, loop: "rise" },
  TypeScript: { Icon: Braces, loop: "quarter" },
  "React.js": { Icon: Atom, loop: "orbit" },
  "Node.js": { Icon: Server, loop: "boxes" },
  "Express.js": { Icon: Route, loop: "boxes" },
  MongoDB: { Icon: Database, loop: "cloud" },
  Firebase: { Icon: Flame, loop: "rise" },
  "Redux Toolkit": { Icon: Layers, loop: "cloud" },
};

/**
 * Strip under the hero: core stack items on a 32s loop (pauses on hover/focus
 * and off-screen), each icon with a small loop of its own. Each item jumps to
 * Capabilities. Under reduced motion the strip stands still, so the first copy
 * wraps onto as many centered rows as it needs and the duplicates are hidden:
 * every item stays visible and reachable.
 */
export function CapabilityMarquee() {
  const ref = useRef<HTMLDivElement>(null);
  useInViewAttribute(ref, { amount: 0.1, once: false });

  return (
    <div>
      <div ref={ref} data-cap-strip="" role="group" aria-label="Core stack (links to Capabilities)">
        <Marquee
          duration={32}
          pauseOnHover
          className="bleed-x marquee-fade rule-t rule-b bg-card/60"
          trackClassName="items-center [html.js_[data-cap-strip]:not([data-inview])_&]:[animation-play-state:paused] motion-reduce:w-full motion-reduce:[&>[inert]]:hidden"
          groupClassName="items-center motion-reduce:w-full motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-2"
        >
          {coreStack.map((label) => {
            const { Icon, loop } = ICONS[label] ?? { Icon: Code2, loop: "quarter" };
            return (
              <Fragment key={label}>
                <ScrollLink
                  to="skills"
                  title={`${label} — see Capabilities`}
                  className="group/item flex shrink-0 items-center gap-2.5 rounded-full px-5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <span data-loop={loop} className="flex size-8 items-center justify-center md:size-9">
                    <Icon aria-hidden="true" strokeWidth={1.5} className="size-6 text-primary/80 md:size-7" />
                  </span>
                  <span
                    className={cn(
                      "mono-label whitespace-nowrap uppercase text-muted-foreground transition-colors",
                      "group-hover/item:text-accent",
                    )}
                  >
                    {label}
                  </span>
                </ScrollLink>
                <span aria-hidden="true" className="size-1.5 shrink-0 self-center rounded-full bg-primary/50 motion-reduce:hidden" />
              </Fragment>
            );
          })}
        </Marquee>
      </div>
    </div>
  );
}
