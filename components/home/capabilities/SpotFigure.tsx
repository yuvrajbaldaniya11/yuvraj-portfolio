"use client";

import type { MouseEvent, ReactNode } from "react";

function onSpot(e: MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--gx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
  el.style.setProperty("--gy", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
}

/** <figure> whose `.cap-spot` radial highlight follows the cursor (--gx / --gy). */
export function SpotFigure({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <figure onMouseMove={onSpot} className={className}>
      {children}
    </figure>
  );
}
