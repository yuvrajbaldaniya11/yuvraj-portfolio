import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Mono accent chip with glow (+ stronger glow on hover). Renders `.tech-chip`. */
export function TechChip({
  children,
  className,
  as: Comp = "span",
}: {
  children: ReactNode;
  className?: string;
  as?: "span" | "li";
}) {
  return <Comp className={cn("tech-chip", className)}>{children}</Comp>;
}
