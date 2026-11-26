"use client";

import { useSyncExternalStore } from "react";
import {
  ACCENT_KEY,
  ACCENT_KEYS,
  COLOR_MODE_KEY,
  DEFAULT_ACCENT,
  MOTION_KEY,
  motionPaused,
  type Accent,
  type ColorMode,
} from "@/lib/theme";

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-mode", "data-accent", "data-motion"],
  });
  return () => mo.disconnect();
}

const getMode = (): ColorMode =>
  document.documentElement.getAttribute("data-color-mode") === "light" ? "light" : "dark";

const getAccent = (): Accent => {
  const a = document.documentElement.getAttribute("data-accent");
  return a && (ACCENT_KEYS as string[]).includes(a) ? (a as Accent) : DEFAULT_ACCENT;
};

/** Current color mode, kept in sync with html[data-color-mode]. "dark" on the server. */
export function useColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, getMode, () => "dark");
}

/** Current accent key, kept in sync with html[data-accent]. "green" on the server. */
export function useAccent(): Accent {
  return useSyncExternalStore(subscribe, getAccent, () => DEFAULT_ACCENT);
}

/** Apply and persist the color mode ("yb-dark-mode" = "true" | "false"). */
export function setColorMode(mode: ColorMode) {
  document.documentElement.setAttribute("data-color-mode", mode);
  try {
    localStorage.setItem(COLOR_MODE_KEY, String(mode === "dark"));
  } catch {}
}

/** Apply and persist the accent palette ("yb-accent"). */
export function setAccent(accent: Accent) {
  document.documentElement.setAttribute("data-accent", accent);
  try {
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {}
}

/** true while animations are paused (html[data-motion="off"]). false on the server. */
export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribe, motionPaused, () => false);
}

/** Apply and persist the "Pause animations" switch ("yb-motion" = "off"). */
export function setMotionPaused(paused: boolean) {
  const html = document.documentElement;
  if (paused) html.setAttribute("data-motion", "off");
  else html.removeAttribute("data-motion");
  try {
    if (paused) localStorage.setItem(MOTION_KEY, "off");
    else localStorage.removeItem(MOTION_KEY);
  } catch {}
}
