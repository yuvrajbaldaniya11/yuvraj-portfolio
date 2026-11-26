"use client";

import { useCallback, useEffect, useRef } from "react";
import { prefersReducedMotion } from "./useReducedMotionPref";
import { useInViewAttribute } from "./useInViewAttribute";

export type CountUpProps = {
  value: number;
  /** Start value. Default 0. */
  from?: number;
  /** Minimum digits, zero-padded (reference stats use 2). Default 0. */
  pad?: number;
  prefix?: string;
  suffix?: string;
  /** ms. Default 1500 (expo-out). */
  duration?: number;
  /** Count only on the first entry. false = re-count on every entry (reset on leave). Default true. */
  once?: boolean;
  /** Fraction of the element that must be visible to start. Default 0.5. */
  amount?: number;
  className?: string;
};

const fmt = (n: number, pad: number) => String(Math.round(n)).padStart(pad, "0");
const outExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Number that counts up when it scrolls into view (first entry only, or every
 * entry with `once={false}`: leaving cancels the count and resets to `from`).
 * The server (and no-JS / reduced-motion) render shows the final value; screen
 * readers get the final value only.
 */
export function CountUp({
  value,
  from = 0,
  pad = 0,
  prefix = "",
  suffix = "",
  duration = 1500,
  once = true,
  amount = 0.5,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef(0);

  const onChange = useCallback(
    (inView: boolean) => {
      const el = numRef.current;
      if (!el || prefersReducedMotion()) return;
      cancelAnimationFrame(rafRef.current);
      el.textContent = fmt(from, pad);
      if (!inView) return;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        el.textContent = fmt(from + (value - from) * outExpo(t), pad);
        if (t < 1) rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [value, from, pad, duration],
  );
  useInViewAttribute(ref, { amount, once, onChange });
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">
        {prefix}
        <span ref={numRef}>{fmt(value, pad)}</span>
        {suffix}
      </span>
      <span className="sr-only">{`${prefix}${value}${suffix}`}</span>
    </span>
  );
}
