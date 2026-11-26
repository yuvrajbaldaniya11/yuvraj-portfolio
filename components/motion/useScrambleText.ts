"use client";

import { useEffect, useRef } from "react";
import { motionPaused } from "@/lib/theme";
import { prefersReducedMotion } from "./useReducedMotionPref";

export const SCRAMBLE_CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ01<>/#$%&*";

export type ScrambleOptions = {
  /** ms each phrase stays settled. Default 1700. */
  hold?: number;
  /** ms of the left-to-right decode. Default 520. */
  decode?: number;
  charset?: string;
};

/**
 * Cycles `phrases` in the element behind the returned ref: hold, then decode
 * the next one left to right with random glyphs (spaces kept). Frames are
 * written straight to the element's text (no React render per frame). The
 * server and first client render show phrases[0] (render it as the element's
 * children); reduced motion keeps it static, and the "Pause animations" switch
 * (html[data-motion="off"]) holds the current phrase until it is turned off.
 */
export function useScrambleText<T extends HTMLElement = HTMLSpanElement>(
  phrases: readonly string[],
  { hold = 1700, decode = 520, charset = SCRAMBLE_CHARSET }: ScrambleOptions = {},
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || phrases.length < 2 || prefersReducedMotion()) return;
    let index = 0;
    let timer = 0;
    let raf = 0;

    const run = () => {
      if (motionPaused()) {
        timer = window.setTimeout(run, hold);
        return;
      }
      index = (index + 1) % phrases.length;
      const target = phrases[index];
      const start = performance.now();
      const frame = (now: number) => {
        const p = Math.min(1, (now - start) / decode);
        const settled = Math.floor(p * target.length);
        let out = "";
        for (let i = 0; i < target.length; i++) {
          const c = target[i];
          out += i < settled || c === " " ? c : charset[Math.floor(Math.random() * charset.length)];
        }
        el.textContent = out;
        if (p < 1) raf = requestAnimationFrame(frame);
        else timer = window.setTimeout(run, hold);
      };
      raf = requestAnimationFrame(frame);
    };

    timer = window.setTimeout(run, hold);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      el.textContent = phrases[0] ?? "";
    };
  }, [phrases, hold, decode, charset]);

  return ref;
}
