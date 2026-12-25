"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import type { AppScreen, Project } from "@/content/types";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";
import { AppMark } from "@/components/work/AppMark";
import { phoneScreens, previewTrio } from "@/components/work/PhoneScreen";
import { phoneStyle } from "@/components/work/phone-style";
import { ProjectDetailsModal } from "@/components/work/ProjectDetailsModal";
import { STATUS_GROUPS, statusGroup, statusLabel, type StatusGroup } from "@/components/work/project-status";
import "@/components/work/screens.css";
import "./app-carousel.css";

type Filter = "all" | StatusGroup;

/** How long each screen of the centre phone stays up. */
const SCREEN_MS = 2600;
/** Screens shown per app before the carousel moves on. */
const SCREENS_PER_APP = 4;
/** Phones rendered on each side of the centre one. */
const SIDE = 3;
/** Stage colour for a project without its own tint: dark in both themes, like the phones. */
const FALLBACK_TINT = "#1f2933";

/** Who it was built for, short: the category already says "Client". */
const CONTEXT: Record<Project["context"], string> = {
  "Avatari Infotech": "Avatari Infotech",
  "Avatari Infotech · Client": "Avatari Infotech",
  "Freelance · Client": "Freelance",
  Personal: "Personal",
};

/** Screens the centre phone pages through: the preview's hero first, then the rest in order. */
function cycleScreens(p: Project): AppScreen[] {
  const all = phoneScreens(p);
  const hero = previewTrio(p)?.[1];
  if (!hero) return all;
  return [hero, ...all.filter((s) => s !== hero)];
}

/**
 * Every app and project as phones on a 3D arc. The centre phone runs the app
 * (its screens crossfade on their own), the rest turn toward it; swipe, the
 * arrows, the arrow keys or a click on a side phone moves along, and the dock
 * of app icons below jumps straight to any of them. After a few screens it
 * moves to the next app by itself, unless hovered, focused, out of view,
 * under reduced motion or with the site's "Pause animations" switch on.
 */
export function AppCarousel({ projects, actions }: { projects: Project[]; actions?: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [active, setActive] = useState(0);
  const [shot, setShot] = useState(0);
  const [hold, setHold] = useState(false);
  const [visible, setVisible] = useState(false);
  const [motionOff, setMotionOff] = useState(false);
  const [details, setDetails] = useState<number | null>(null);
  const reduced = useReducedMotionPref();
  const rootRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const dragX = useRef<number | null>(null);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: projects.length, live: 0, incoming: 0, other: 0 };
    for (const p of projects) c[statusGroup(p)] += 1;
    return c;
  }, [projects]);
  const list = useMemo(
    () => (filter === "all" ? projects : projects.filter((p) => statusGroup(p) === filter)),
    [filter, projects],
  );
  const n = list.length;
  const current = list[active] ?? list[0];
  const screens = useMemo(() => (current ? cycleScreens(current) : []), [current]);

  const go = useCallback(
    (i: number) => {
      setActive(((i % n) + n) % n);
      setShot(0);
    },
    [n],
  );

  // The site-wide pause switch flips html[data-motion]; follow it live.
  useEffect(() => {
    const html = document.documentElement;
    const read = () => setMotionOff(html.getAttribute("data-motion") === "off");
    read();
    const mo = new MutationObserver(read);
    mo.observe(html, { attributes: true, attributeFilter: ["data-motion"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = visible && !hold && !reduced && !motionOff && details === null && n > 0;

  // Page through the centre app's screens, then move to the next app.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      const last = Math.min(screens.length, SCREENS_PER_APP) - 1;
      if (shot >= last) go(active + 1);
      else setShot((s) => s + 1);
    }, SCREEN_MS);
    return () => clearTimeout(t);
  }, [playing, shot, active, screens.length, go]);

  // Keep the chosen app's dock icon in view, scrolling only the dock.
  useEffect(() => {
    const dock = dockRef.current;
    const btn = dock?.querySelector<HTMLElement>(`[data-i="${active}"]`);
    if (!dock || !btn) return;
    dock.scrollTo({ left: btn.offsetLeft - dock.clientWidth / 2 + btn.offsetWidth / 2 });
  }, [active, filter]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  };
  const onPointerDown = (e: PointerEvent) => {
    dragX.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (dragX.current === null) return;
    const dx = e.clientX - dragX.current;
    dragX.current = null;
    if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
  };

  const filters: { id: Filter; label: string }[] = [{ id: "all", label: "All" }, ...STATUS_GROUPS];
  const status = current ? statusLabel(current) : null;
  const pad = (x: number) => String(x).padStart(2, "0");

  if (!current) return null;

  return (
    <div
      ref={rootRef}
      onPointerEnter={() => setHold(true)}
      onPointerLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
      }}
    >
      <div role="group" aria-label="Filter projects by release state" className="mb-6 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={filter === f.id}
            onClick={() => {
              setFilter(f.id);
              setActive(0);
              setShot(0);
            }}
            className={cn(
              "btn-push inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              filter === f.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-foreground hover:border-foreground",
            )}
          >
            {f.label}
            <span className={cn("font-mono text-xs", filter !== f.id && "text-muted-foreground")}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden border border-border bg-card">
        {/* Stage: decorative phones; the panel below names the app and holds the controls. */}
        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="Apps, use the arrow keys to move"
          tabIndex={0}
          onKeyDown={onKey}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (dragX.current = null)}
          className="cf-stage outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          style={{ "--tint": current.tint ?? FALLBACK_TINT } as CSSProperties}
        >
          {list.map((p, i) => {
            let d = i - active;
            if (d > n / 2) d -= n;
            if (d < -n / 2) d += n;
            const ad = Math.abs(d);
            if (ad > SIDE + 1) return null;
            const isActive = d === 0;
            return (
              <div
                key={p.slug}
                aria-hidden="true"
                className="cf-item"
                data-active={isActive ? "" : undefined}
                data-far={ad > SIDE ? "" : undefined}
                onClick={() => !isActive && go(i)}
                style={{ "--d": d, "--ad": ad, "--rd": Math.max(-1.5, Math.min(1.5, d)) } as CSSProperties}
              >
                <CarouselPhone project={p} screens={isActive ? screens : cycleScreens(p).slice(0, 1)} shot={isActive ? shot : 0} />
              </div>
            );
          })}

          {/* Counter and arrows over the stage. */}
          <span className="absolute left-4 top-4 z-20 rounded-full bg-black/60 px-3 py-1 font-mono text-xs font-medium text-white">
            {pad(active + 1)} / {pad(n)}
          </span>
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Previous app"
              className="btn-push grid size-11 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Next app"
              className="btn-push grid size-11 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </div>
        </div>

        <div aria-hidden="true" className="h-0.5 bg-border">
          <div
            key={`${current.slug}-${shot}-${playing}`}
            className="cf-progress h-full bg-primary"
            data-run={playing ? "" : undefined}
            style={{ "--cf-ms": `${SCREEN_MS}ms` } as CSSProperties}
          />
        </div>

        {/* The chosen app. */}
        <div aria-live={playing ? "off" : "polite"} className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:gap-6 md:p-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <AppMark project={current} size={56} />
            <div className="min-w-0">
              <h4 className="text-xl font-extrabold tracking-tight md:text-2xl">{current.title}</h4>
              <p className="mono-label mt-1 uppercase !text-[0.62rem] text-muted-foreground">
                {current.category} · {CONTEXT[current.context]}
                {status && <span className={cn(statusGroup(current) === "live" && "text-accent")}> · {status}</span>}
              </p>
              <p className="mt-2 text-sm text-muted-foreground md:text-base">{current.tagline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/works/${current.slug}`}
              className="btn-push inline-flex items-center gap-1.5 rounded-full border border-primary/50 px-5 py-3 text-sm font-semibold text-accent hover:border-primary"
            >
              Case study
              <span className="sr-only">: {current.title}</span>
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => setDetails(active)}
              className="btn-push inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-sm font-semibold transition-colors hover:border-primary/70 hover:text-accent"
            >
              <LayoutGrid aria-hidden="true" className="size-4" />
              Details
              <span className="sr-only">: {current.title}</span>
            </button>
          </div>
        </div>

        {/* Dock: every app in the current filter, one tap away. */}
        <div
          ref={dockRef}
          role="group"
          aria-label="Choose an app"
          className="cf-dock flex gap-2.5 overflow-x-auto border-t border-border px-5 pb-4 pt-5"
        >
          {list.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              data-i={i}
              onClick={() => go(i)}
              aria-pressed={i === active}
              aria-label={p.title}
              title={p.title}
              className={cn(
                "cf-dock-btn shrink-0 rounded-[14px] p-0.5 ring-2 ring-transparent",
                i === active ? "ring-primary" : "opacity-70 hover:opacity-100",
              )}
            >
              <AppMark project={p} size={44} />
            </button>
          ))}
        </div>
      </div>

      {actions && <div className="mt-8 flex flex-wrap items-center justify-center gap-3">{actions}</div>}

      <ProjectDetailsModal projects={list} index={details} onClose={() => setDetails(null)} />
    </div>
  );
}

/** A phone for the stage: the given screens stacked, the `shot`-th one showing. */
function CarouselPhone({ project, screens, shot }: { project: Project; screens: AppScreen[]; shot: number }) {
  const first = screens[0];
  if (!first) {
    return (
      <div className="phone">
        <div
          className="phone-screen flex flex-col items-center justify-center gap-3 px-4 text-center"
          // Inline: screens.css sets .phone-screen's background outside the utility layer.
          style={{ background: "linear-gradient(180deg, #1c2430, #0d1117)" }}
        >
          <AppMark project={project} size={64} />
          <span className="text-sm font-bold text-white">{project.title}</span>
          <span className="font-mono text-[0.6rem] uppercase tracking-wider text-white/70">Screens coming soon</span>
        </div>
      </div>
    );
  }
  return (
    <div className="phone" data-frame={first.frame} style={phoneStyle(first)}>
      <div className="phone-screen">
        {screens.slice(0, SCREENS_PER_APP).map((s, k) => (
          <Image
            key={s.src}
            src={s.src}
            alt=""
            width={s.width}
            height={s.height}
            sizes="240px"
            draggable={false}
            className="cf-shot size-full"
            data-on={k === shot ? "" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
