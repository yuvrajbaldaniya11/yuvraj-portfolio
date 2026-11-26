import { cn } from "@/lib/utils";
import { MotionToggle } from "./MotionToggle";
import { PalettePopover } from "./PalettePopover";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Theme toggle + accent palette pair (plus the "Pause animations" switch unless
 * `motion={false}`), as used in the header and mobile menu.
 * `sheet` forces the palette's bottom-sheet mode (use inside clipped containers).
 */
export function ThemeControls({
  className,
  sheet,
  motion = true,
}: {
  className?: string;
  sheet?: boolean;
  motion?: boolean;
}) {
  return (
    <div className={cn("relative flex items-center gap-1", className)}>
      {motion && <MotionToggle />}
      <ThemeToggle />
      <PalettePopover sheet={sheet} />
    </div>
  );
}
