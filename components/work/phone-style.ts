import type { CSSProperties } from "react";
import type { AppScreen } from "@/content/types";

/**
 * Frame geometry for a screen: the screen's own aspect ratio (device captures
 * are wider than iPhone-size ones), never taller than 9:19.5 (a long scrolling
 * design export is cropped at the bottom instead), with corner radii that stay
 * circular at that ratio.
 */
export function phoneStyle(screen: Pick<AppScreen, "width" | "height" | "frame">): CSSProperties {
  // Store art keeps its own ratio and gets a smaller corner: it is a card, not a phone.
  if (screen.frame === "none") {
    const ratio = screen.width / screen.height;
    const r = `7% / ${(7 * ratio).toFixed(2)}%`;
    return { aspectRatio: String(ratio), borderRadius: r, "--screen-r": r } as CSSProperties;
  }
  const ratio = Math.max(screen.width / screen.height, 9 / 19.5);
  const r = (x: number) => `${x}% / ${(x * ratio).toFixed(2)}%`;
  return { aspectRatio: String(ratio), borderRadius: r(14), "--screen-r": r(11) } as CSSProperties;
}
