// Theme + accent config shared by the head script (app/layout.tsx), the CSS
// (app/globals.css: html[data-color-mode] / html[data-accent]) and the toggles.

export const COLOR_MODE_KEY = "yb-dark-mode";
export const ACCENT_KEY = "yb-accent";
/** "off" while the visitor has paused animations (html[data-motion="off"]). */
export const MOTION_KEY = "yb-motion";

export type ColorMode = "dark" | "light";

/** Swatch colors per mode. Must match the html[data-accent] blocks in globals.css. */
export const ACCENTS = {
  blue: { name: "Klein Blue", dark: "231 100% 79%", light: "233 73% 48%" },
  cyan: { name: "Cyan", dark: "187 92% 69%", light: "192 80% 28%" },
  green: { name: "Emerald", dark: "142 69% 58%", light: "161 90% 26%" },
  orange: { name: "Amber", dark: "27 96% 61%", light: "21 90% 42%" },
  pink: { name: "Rose", dark: "330 85% 70%", light: "330 76% 42%" },
  purple: { name: "Violet", dark: "251 91% 76%", light: "262 83% 50%" },
} as const;

export type Accent = keyof typeof ACCENTS;
export const ACCENT_KEYS = Object.keys(ACCENTS) as Accent[];
export const DEFAULT_ACCENT: Accent = "green";

/**
 * Inline <head> script: applies the stored mode/accent/motion switch before first paint,
 * adds `html.js` (enables reveal hidden-states) and removes it again after 4s
 * if React never mounted, so content is never stuck hidden.
 */
export const themeScript = `(function(){var d=document.documentElement;try{var m=localStorage.getItem("${COLOR_MODE_KEY}");var a=localStorage.getItem("${ACCENT_KEY}");d.setAttribute("data-color-mode",m==="false"?"light":"dark");d.setAttribute("data-accent",${JSON.stringify(ACCENT_KEYS)}.indexOf(a)>-1?a:"${DEFAULT_ACCENT}");if(localStorage.getItem("${MOTION_KEY}")==="off")d.setAttribute("data-motion","off")}catch(e){}d.classList.add("js");setTimeout(function(){if(!window.__ybMounted)d.classList.remove("js")},4000)})()`;

export function readStoredMode(): ColorMode {
  try {
    return localStorage.getItem(COLOR_MODE_KEY) === "false" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function readStoredAccent(): Accent {
  try {
    const a = localStorage.getItem(ACCENT_KEY);
    return a && (ACCENT_KEYS as string[]).includes(a) ? (a as Accent) : DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

export function readStoredMotionPaused(): boolean {
  try {
    return localStorage.getItem(MOTION_KEY) === "off";
  } catch {
    return false;
  }
}

/** true while the site-wide "Pause animations" switch is on. */
export function motionPaused(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "off";
}
