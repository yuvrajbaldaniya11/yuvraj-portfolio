"use client";

import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { themeButtonClass } from "./ThemeToggle";
import { setMotionPaused, useMotionPaused } from "./useTheme";

/**
 * "Pause animations" switch (WCAG 2.2.2): toggles html[data-motion="off"],
 * which freezes every CSS loop (globals.css), hides the ping rings and name
 * glint, and stops the JS loops (tagline scramble, mind-map dots). Persisted.
 */
export function MotionToggle({ className }: { className?: string }) {
  const paused = useMotionPaused();
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      className={cn(themeButtonClass, className)}
      aria-label="Pause animations"
      aria-pressed={paused}
      title={paused ? "Resume animations" : "Pause animations"}
    >
      {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
    </button>
  );
}
