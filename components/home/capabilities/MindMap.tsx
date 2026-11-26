"use client";

import { useCallback, useEffect, useRef, type CSSProperties } from "react";
import { animate, type AnimationPlaybackControls } from "motion/react";
import type { SkillGroup } from "@/content/types";
import { useInViewAttribute } from "@/components/motion/useInViewAttribute";
import { prefersReducedMotion } from "@/components/motion/useReducedMotionPref";
import { DESC_SIZE, HEAD_H, ITEM_SIZE, BLOCK_W, ROOT, W, edgePaths, layout } from "./map-layout";

const IN_OUT_QUAD = [0.455, 0.03, 0.515, 0.955] as const;

/** Site-wide "pause animations" switch (html[data-motion="off"]), WCAG 2.2.2. */
const motionPaused = () => document.documentElement.dataset.motion === "off";

export function MindMap({ groups, title, subtitle }: { groups: SkillGroup[]; title: string; subtitle: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const pulses = useRef<AnimationPlaybackControls[]>([]);
  const { blocks, height, rootY } = layout(groups);
  const rootMid = rootY + ROOT.h / 2;
  const edges = edgePaths(blocks, rootMid);

  // Dots travel each edge (getPointAtLength, 2.4s inOutQuad, staggered) while in
  // view. Leaving the view resets the edges to undrawn (CSS), so the dots are
  // stopped and hidden too, and re-entry starts them again with the original
  // delays, after their edges have redrawn.
  const onChange = useCallback((inView: boolean) => {
    const svg = ref.current?.querySelector("svg");
    if (!inView) {
      pulses.current.splice(0).forEach((p) => p.stop());
      svg?.querySelectorAll("[data-pulse]").forEach((dot) => dot.setAttribute("opacity", "0"));
      return;
    }
    if (!svg || pulses.current.length || prefersReducedMotion()) return;
    const edges = svg.querySelectorAll<SVGPathElement>("[data-edge]");
    svg.querySelectorAll<SVGCircleElement>("[data-pulse]").forEach((dot, i) => {
      const edge = edges[i];
      if (!edge) return;
      const len = edge.getTotalLength();
      pulses.current.push(
        animate(0, 1, {
          duration: 2.4,
          ease: IN_OUT_QUAD,
          delay: 0.9 + i * 0.35,
          repeat: Infinity,
          onUpdate: (t) => {
            const p = edge.getPointAtLength(t * len);
            dot.setAttribute("cx", String(p.x));
            dot.setAttribute("cy", String(p.y));
            dot.setAttribute("opacity", t > 0.04 && t < 0.96 ? "1" : "0");
          },
        }),
      );
    });
    if (motionPaused()) pulses.current.forEach((p) => p.pause());
  }, []);

  useInViewAttribute(ref, { amount: 0.15, once: false, onChange });
  useEffect(() => {
    const list = pulses.current;
    // The pulse loop is JS-driven, so follow the pause switch here (CSS loops
    // are paused by the stylesheet).
    const mo = new MutationObserver(() => list.forEach((p) => (motionPaused() ? p.pause() : p.play())));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    return () => {
      mo.disconnect();
      list.forEach((p) => p.stop());
    };
  }, []);

  return (
    <div ref={ref} className="skl-map overflow-x-auto" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" style={{ minWidth: 920 }}>
        {blocks.map((b, i) => (
          <path
            key={b.group.title}
            data-edge=""
            d={edges[i]}
            pathLength={1}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.7}
            className="skl-edge"
            style={{ "--i": i } as CSSProperties}
          />
        ))}
        {blocks.map((b) => (
          <circle key={b.group.title} data-pulse="" r={3.4} fill="hsl(var(--primary))" opacity={0} />
        ))}
        <g className="skl-root">
          <rect
            x={ROOT.x}
            y={rootY}
            width={ROOT.w}
            height={ROOT.h}
            rx={14}
            fill="hsl(var(--card))"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
          />
          <text
            x={ROOT.x + ROOT.w / 2}
            y={rootY + 30}
            textAnchor="middle"
            className="fill-foreground"
            fontSize={17}
            fontWeight={800}
            letterSpacing="0.5"
          >
            {title}
          </text>
          <text
            x={ROOT.x + ROOT.w / 2}
            y={rootY + 50}
            textAnchor="middle"
            className="fill-muted-foreground"
            fontSize={11}
            fontFamily="var(--font-mono)"
            letterSpacing="1"
          >
            {subtitle}
          </text>
        </g>
        {blocks.map((b, i) => {
          const tx = b.x + 10;
          const railX = tx + 2;
          const first = b.itemY[0];
          const last = b.itemY[b.itemY.length - 1];
          return (
            <g key={b.group.title} className="skl-branch" style={{ "--i": i } as CSSProperties}>
              <rect
                x={b.x}
                y={b.top}
                width={BLOCK_W}
                height={HEAD_H}
                rx={9}
                fill="hsl(var(--secondary))"
                stroke="hsl(var(--border))"
                strokeWidth={1.2}
              />
              <text
                x={tx}
                y={b.top + 23}
                fontSize={13.5}
                fontWeight={700}
                letterSpacing="0.4"
                fontFamily="var(--font-mono)"
                className="fill-foreground"
              >
                {b.group.title.toUpperCase()}
              </text>
              <text fontSize={DESC_SIZE} className="fill-muted-foreground">
                {b.desc.map((line, k) => (
                  <tspan key={k} x={tx} y={b.descY[k]}>
                    {line}
                  </tspan>
                ))}
              </text>
              {/* Item rail: a hairline with an accent bead per item. */}
              <line
                x1={railX}
                x2={railX}
                y1={first - 15}
                y2={last - 4.5}
                stroke="hsl(var(--border))"
                strokeWidth={1.2}
              />
              {b.itemY.map((y, j) => (
                <circle key={j} cx={railX} cy={y - 4.5} r={2.3} fill="hsl(var(--primary))" fillOpacity={0.6} />
              ))}
              <text fontSize={ITEM_SIZE} className="fill-foreground" fillOpacity={0.84}>
                {b.group.items.map((item, j) => (
                  <tspan key={item} x={tx + 14} y={b.itemY[j]}>
                    {item}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
