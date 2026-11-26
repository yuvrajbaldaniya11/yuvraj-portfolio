"use client";

import { useEffect, useRef } from "react";

const INTERACTIVE = "a, button, [role='button'], input, textarea, select, summary, label, [data-cursor]";
const ENABLE_QUERY = "(pointer: fine) and (min-width: 768px) and (prefers-reduced-motion: no-preference)";

/**
 * Accent dot (follows exactly) + 36px ring (lerp .16) that grows 1.9× with an
 * accent border over interactive elements. Only for fine pointers ≥768px and
 * without reduced motion; the native cursor is hidden only while active.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia(ENABLE_QUERY);
    let stop: (() => void) | null = null;

    const start = () => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      if (!dot || !ring) return null;
      const html = document.documentElement;
      let mx = -100;
      let my = -100;
      let rx = -100;
      let ry = -100;
      let hover = false;
      let seen = false;
      let raf = 0;
      let drawnHover: boolean | null = null;

      const show = (v: boolean) => {
        dot.style.opacity = v && !hover ? "1" : "0";
        ring.style.opacity = v ? "1" : "0";
      };
      // The rAF loop only runs while the ring is still catching up with the
      // pointer: it starts on pointermove and stops once settled (no idle 60fps).
      const loop = () => {
        rx += (mx - rx) * 0.16;
        ry += (my - ry) * 0.16;
        const settled = Math.abs(mx - rx) < 0.1 && Math.abs(my - ry) < 0.1;
        if (settled) {
          rx = mx;
          ry = my;
        }
        dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
        ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${hover ? 1.9 : 1})`;
        if (drawnHover !== hover) {
          drawnHover = hover;
          ring.style.borderColor = hover ? "hsl(var(--primary))" : "hsl(var(--border))";
        }
        raf = settled ? 0 : requestAnimationFrame(loop);
      };
      const kick = () => {
        if (!raf && !document.hidden) raf = requestAnimationFrame(loop);
      };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        mx = e.clientX;
        my = e.clientY;
        if (!seen) {
          seen = true;
          rx = mx;
          ry = my;
          html.classList.add("has-custom-cursor");
        }
        const t = e.target;
        hover = t instanceof Element && t.closest(INTERACTIVE) !== null;
        show(true);
        kick();
      };
      const onLeave = () => show(false);
      const onVisibility = () => {
        if (document.hidden) {
          cancelAnimationFrame(raf);
          raf = 0;
        } else if (seen) {
          kick();
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("visibilitychange", onVisibility);
        cancelAnimationFrame(raf);
        html.classList.remove("has-custom-cursor");
        show(false);
      };
    };

    const sync = () => {
      stop?.();
      stop = mq.matches ? start() : null;
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop?.();
    };
  }, []);

  return (
    <>
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[100] hidden size-2 rounded-full bg-primary opacity-0 md:block"
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[100] hidden size-9 rounded-full border opacity-0 transition-[border-color] duration-200 md:block"
      />
    </>
  );
}
