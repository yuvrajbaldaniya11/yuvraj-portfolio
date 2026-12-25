"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import type { AppScreen } from "@/content/types";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";
import { phoneStyle } from "./phone-style";
import "./screens.css";

const CYCLE_MS = 2800;

/**
 * Hero phone that pages through the app's screens on its own (crossfade and a
 * small rise, screens.css), like the reference's panning phone. It pauses
 * while hovered or focused, while scrolled out of view, under reduced motion
 * and while the site's "Pause animations" switch is on. The dots below pick a
 * screen directly; the bar under them fills over one slide.
 */
export function PhoneCycler({ screens, title }: { screens: AppScreen[]; title: string }) {
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotionPref();
  const ref = useRef<HTMLDivElement>(null);

  // The site-wide pause switch flips html[data-motion]; follow it live.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setPaused(html.getAttribute("data-motion") === "off");
    read();
    const mo = new MutationObserver(read);
    mo.observe(html, { attributes: true, attributeFilter: ["data-motion"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = visible && !hold && !reduced && !paused && screens.length > 1;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setActive((i) => (i + 1) % screens.length), CYCLE_MS);
    return () => clearTimeout(t);
  }, [playing, active, screens.length]);

  return (
    <div
      ref={ref}
      className="cycler w-full max-w-[260px]"
      data-playing={playing ? "" : undefined}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      style={{ "--cycle": `${CYCLE_MS}ms` } as CSSProperties}
    >
      <div className="phone" data-frame={screens[0].frame} style={phoneStyle(screens[0])}>
        <div className="phone-screen">
          {screens.map((s, i) => (
            <div key={s.src} className="cycler-slide" data-active={i === active ? "" : undefined} aria-hidden={i !== active}>
              <Image
                src={s.src}
                alt={s.alt}
                width={s.width}
                height={s.height}
                sizes="260px"
                priority={i === 0}
                // Only the current and next screens load eagerly; the rest when they come up.
                loading={i === 0 ? undefined : Math.abs(i - active) <= 1 ? "eager" : "lazy"}
                className="size-full"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5" role="group" aria-label={`${title} screens`}>
        <div className="flex flex-wrap justify-center">
          {screens.map((s, i) => (
            <button
              key={s.src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Screen ${i + 1} of ${screens.length}: ${s.alt}`}
              aria-current={i === active ? "true" : undefined}
              className="group/dot relative grid size-6 place-items-center"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full bg-white/40 transition-all duration-300 group-hover/dot:bg-white/80",
                  i === active ? "w-5 bg-white" : "w-1.5",
                )}
              />
            </button>
          ))}
        </div>
        <div aria-hidden="true" className="mx-auto mt-2 h-0.5 w-20 overflow-hidden rounded-full bg-white/20">
          {/* key restarts the fill animation on every slide. */}
          <div key={active} className="cycler-bar h-full bg-white" />
        </div>
      </div>
    </div>
  );
}

