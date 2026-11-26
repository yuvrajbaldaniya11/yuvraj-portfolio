"use client";

import { Children, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { useInViewAttribute } from "./useInViewAttribute";

export type StaggerProps = {
  children: ReactNode;
  /** Container element. Default "div". */
  as?: ElementType;
  /** Wrapper element for each child. Default "div" (use "li" inside a "ul"). */
  itemAs?: ElementType;
  className?: string;
  itemClassName?: string;
  /** Seconds between items. Default .08. */
  step?: number;
  /** Seconds before the first item. Default 0. */
  delay?: number;
  y?: number;
  duration?: number;
  scale?: number;
  fade?: boolean;
  once?: boolean;
  amount?: number;
  ease?: string;
};

/**
 * Reveals each child in sequence when the container scrolls into view. Each
 * child is wrapped in `itemAs` with `data-reveal-item` and its index.
 *
 * @example
 * <Stagger as="ul" itemAs="li" step={0.06} y={16} once={false}>
 *   {rows.map((r) => <Row key={r.id} {...r} />)}
 * </Stagger>
 */
export function Stagger({
  children,
  as: Comp = "div",
  itemAs: Item = "div",
  className,
  itemClassName,
  step = 0.08,
  delay = 0,
  y = 24,
  duration = 0.6,
  scale = 1,
  fade = true,
  once = true,
  amount = 0.2,
  ease,
}: StaggerProps) {
  const ref = useRef<HTMLElement>(null);
  useInViewAttribute(ref, { amount, once });
  const vars = {
    "--reveal-y": `${y}px`,
    "--reveal-duration": `${duration}s`,
    "--reveal-delay": `${delay}s`,
    "--stagger-step": `${step}s`,
    "--reveal-scale": scale,
    "--reveal-from-opacity": fade ? 0 : 1,
    ...(ease ? { "--reveal-ease": ease } : {}),
  } as CSSProperties;
  return (
    <Comp ref={ref} data-reveal-group="" className={className} style={vars}>
      {Children.toArray(children).map((child, i) => (
        <Item
          key={(child as { key?: string | null }).key ?? i}
          data-reveal-item=""
          className={itemClassName}
          style={{ "--i": i } as CSSProperties}
        >
          {child}
        </Item>
      ))}
    </Comp>
  );
}
