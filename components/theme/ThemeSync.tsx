"use client";

import { useLayoutEffect } from "react";
import { readStoredAccent, readStoredMode, readStoredMotionPaused } from "@/lib/theme";

declare global {
  interface Window {
    __ybMounted?: boolean;
  }
}

/**
 * Marks the app as mounted (cancels the no-JS watchdog in the head script) and
 * re-applies the stored theme and motion switch after React's dev remount resets <html> attributes.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    window.__ybMounted = true;
    const html = document.documentElement;
    html.classList.add("js");
    html.setAttribute("data-color-mode", readStoredMode());
    html.setAttribute("data-accent", readStoredAccent());
    if (readStoredMotionPaused()) html.setAttribute("data-motion", "off");
  }, []);
  return null;
}
