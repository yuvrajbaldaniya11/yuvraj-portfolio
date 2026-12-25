import Image from "next/image";
import type { AppScreen, Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { phoneStyle } from "./phone-style";
import "./screens.css";

/** One app screen inside a phone frame, top-aligned (store art: a plain rounded card). */
export function PhoneScreen({
  screen,
  sizes,
  priority = false,
  className,
  decorative = false,
}: {
  screen: AppScreen;
  /** `sizes` for next/image: the frame's rendered width. */
  sizes: string;
  priority?: boolean;
  className?: string;
  /** The screen repeats content described next to it: hide it from assistive tech. */
  decorative?: boolean;
}) {
  return (
    <div className={cn("phone", className)} data-frame={screen.frame} style={phoneStyle(screen)}>
      <div className="phone-screen">
        <Image
          src={screen.src}
          alt={decorative ? "" : screen.alt}
          aria-hidden={decorative || undefined}
          width={screen.width}
          height={screen.height}
          sizes={sizes}
          priority={priority}
          className="size-full"
        />
      </div>
    </div>
  );
}

/** Screens that fit a phone: everything but web pages (frame "browser"). */
export function phoneScreens(project: Project) {
  return project.screenshots.filter((s) => s.frame !== "browser");
}

/** One web page (storefront or admin panel) in a browser frame. */
export function BrowserScreen({ screen, sizes, decorative = false }: { screen: AppScreen; sizes: string; decorative?: boolean }) {
  return (
    <div className="browser">
      <div className="browser-bar" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <Image
        src={screen.src}
        alt={decorative ? "" : screen.alt}
        aria-hidden={decorative || undefined}
        width={screen.width}
        height={screen.height}
        sizes={sizes}
        className="block h-auto w-full"
      />
    </div>
  );
}

/** The three screens a fanned preview shows: left, centre (hero), right. Phone screens only. */
export function previewTrio(project: Project): [AppScreen, AppScreen, AppScreen] | null {
  const all = project.screenshots;
  if (project.previewScreens) {
    const [a, b, c] = project.previewScreens.map((i) => all[i]);
    if (a && b && c && ![a, b, c].some((x) => x.frame === "browser")) return [a, b, c];
  }
  return defaultTrio(phoneScreens(project));
}

function defaultTrio(all: AppScreen[]): [AppScreen, AppScreen, AppScreen] | null {
  if (all.length < 3) return null;
  const onboarding = all.filter((s) => s.kind === "onboarding");
  const features = all.filter((s) => s.kind === "feature");
  const picks = [onboarding[0], features[0], features[1]].filter(Boolean) as AppScreen[];
  for (const s of all) if (picks.length < 3 && !picks.includes(s)) picks.push(s);
  return [picks[0], picks[1], picks[2]];
}

/** "3 onboarding · 5 feature screens", "6 screenshots" for store art, or "8 app · 9 web screens" when both. */
export function screenCounts(project: Project) {
  const web = project.screenshots.filter((s) => s.frame === "browser").length;
  if (web > 0) {
    const app = project.screenshots.length - web;
    return [app ? `${app} app` : null, `${web} web screen${web === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
  }
  if (project.screenshotSource === "store") {
    const n = project.screenshots.length;
    return `${n} screenshot${n === 1 ? "" : "s"}`;
  }
  const onboarding = project.screenshots.filter((s) => s.kind === "onboarding").length;
  const features = project.screenshots.length - onboarding;
  const parts = [
    onboarding ? `${onboarding} onboarding` : null,
    features ? `${features} feature screen${features === 1 ? "" : "s"}` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}
