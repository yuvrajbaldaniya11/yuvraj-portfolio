"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { setColorMode, useColorMode } from "./useTheme";

/** Shared look for the small header icon buttons (theme / palette). */
export const themeButtonClass =
  "relative inline-flex items-center justify-center p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors";

/**
 * Sun/moon button that flips html[data-color-mode] and persists it. Icons are
 * swapped with CSS so the correct one shows before hydration.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const mode = useColorMode();
  const next = mode === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setColorMode(next)}
      className={cn(themeButtonClass, className)}
      aria-label={`Switch to ${next} mode`}
    >
      <Sun className="size-4 light:hidden" aria-hidden="true" />
      <Moon className="hidden size-4 light:block" aria-hidden="true" />
    </button>
  );
}
