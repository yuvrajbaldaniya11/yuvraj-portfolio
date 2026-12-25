import Image from "next/image";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";

/** Two letters for an app without a logo yet ("Task Manager" → "TM"). */
function monogram(title: string) {
  const letters = title
    .replace(/[^A-Za-z ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return letters.length > 1 ? letters : title.slice(0, 2).toUpperCase();
}

/**
 * The app's logo, or a two-letter mark until one is supplied. Decorative: the
 * app's name is always the adjacent text.
 */
export function AppMark({
  project,
  size = 44,
  className,
}: {
  project: Project;
  /** Rendered size in px (square). */
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size };
  if (project.icon) {
    return (
      <Image
        src={project.icon}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        style={style}
        className={cn("shrink-0 rounded-xl border border-border object-cover", className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        "mono-label grid shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 !text-sm font-semibold text-accent",
        className,
      )}
    >
      {monogram(project.title)}
    </span>
  );
}
