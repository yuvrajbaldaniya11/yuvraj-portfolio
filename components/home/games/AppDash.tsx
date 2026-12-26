"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { WORLD_H, draw, jump, newState, release, score, step, type DashApp, type DashState, type Palette } from "./dash-engine";
import "./app-dash.css";

const BEST_KEY = "yb-dash-best";

export type DashProfile = {
  name: string;
  role: string;
  portrait: string | null;
  company: string;
  city: string;
  since: number;
  liveCount: number;
  appCount: number;
  stack: string[];
};

type Phase = "ready" | "run" | "paused" | "over";

// Session best score: sessionStorage behind a tiny external store (no hydration mismatch).
const listeners = new Set<() => void>();
let memoryBest: number | null = null;
function getBest(): number | null {
  try {
    const v = sessionStorage.getItem(BEST_KEY);
    return v ? Number.parseInt(v, 10) : memoryBest;
  } catch {
    return memoryBest;
  }
}
function writeBest(v: number) {
  memoryBest = v;
  try {
    sessionStorage.setItem(BEST_KEY, String(v));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const v = (name: string) => `hsl(${css.getPropertyValue(name).trim()})`;
  return {
    bg: v("--card"),
    fg: v("--foreground"),
    muted: v("--muted-foreground"),
    accent: v("--primary"),
    card: v("--secondary"),
    danger: v("--destructive"),
  };
}

/**
 * App Dash: an endless runner in a landscape phone. A little phone-bot runs
 * along, jumps the bugs and picks up the owner's app icons; each one lands in
 * the "Apps collected" shelf next to the profile card below the phone, with a
 * link to its case study. Space / ↑ / tap to jump (hold for higher), P or Esc
 * to pause. It pauses itself when scrolled away or the tab is hidden.
 */
export function AppDash({ apps, profile }: { apps: DashApp[]; profile: DashProfile }) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [collected, setCollected] = useState<number[]>([]);
  const [final, setFinal] = useState(0);
  const [message, setMessage] = useState("");
  const best = useSyncExternalStore(subscribe, getBest, () => null);

  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const state = useRef<DashState | null>(null);
  state.current ??= newState(apps.length, false);
  const phaseRef = useRef<Phase>("ready");
  const bestRef = useRef<number | null>(null);
  const images = useRef(new Map<number, HTMLImageElement>());
  const view = useRef({ width: 390, scale: 1, dpr: 1 });
  const palette = useRef<Palette | null>(null);
  const deviceRef = useRef<HTMLDivElement>(null);
  const [canFull, setCanFull] = useState(false);
  const [full, setFull] = useState(false);

  // Full screen (landscape where the browser allows it): mostly for phones,
  // where the landscape frame is small inside a portrait page.
  useEffect(() => {
    // Feature detection has to wait for the client; the button is absent from the server render.
    setCanFull(Boolean(document.fullscreenEnabled && deviceRef.current?.requestFullscreen));
    const onChange = () => {
      const on = document.fullscreenElement === deviceRef.current;
      setFull(on);
      if (!on) {
        try {
          screen.orientation?.unlock?.();
        } catch {}
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFull = async () => {
    const el = deviceRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    await el.requestFullscreen().catch(() => {});
    // Not every browser can lock orientation (desktop, iOS): the game still fills the screen.
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await orientation.lock?.("landscape").catch(() => {});
    stageRef.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    bestRef.current = best;
  }, [best]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    palette.current ??= readPalette(canvas);
    const { width, scale, dpr } = view.current;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw(ctx, state.current!, width, palette.current, apps, images.current, bestRef.current);
  }, [apps]);

  const setPhaseBoth = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  // Size the canvas to the screen; redraw on resize and theme/accent changes.
  useEffect(() => {
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    if (!screen || !canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { clientWidth: w, clientHeight: h } = screen;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const scale = h / WORLD_H;
      view.current = { width: w / scale, scale, dpr };
      render();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(screen);
    const mo = new MutationObserver(() => {
      palette.current = null;
      render();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-accent"] });
    fit();
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [render]);

  // Icons load on first Play, at the small size the game draws them.
  const loadIcons = () => {
    if (images.current.size) return;
    apps.forEach((a, i) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = a.icon;
      images.current.set(i, img);
    });
  };

  // The loop runs only while playing.
  useEffect(() => {
    if (phase !== "run") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const s = state.current!;
      const got = step(s, dt, view.current.width);
      if (got !== null) setCollected((c) => (c.includes(got) ? c : [...c, got]));
      render();
      if (s.dead) {
        const total = score(s);
        const isBest = bestRef.current === null || total > bestRef.current;
        if (isBest) writeBest(total);
        setFinal(total);
        setPhaseBoth("over");
        setMessage(`Game over. ${total} points, ${s.taken} apps collected.${isBest ? " New best score." : ""}`);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, render]);

  // Pause when scrolled out of view or the tab is hidden.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const pause = () => {
      if (phaseRef.current === "run") setPhaseBoth("paused");
    };
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && pause(), { threshold: 0.3 });
    io.observe(stage);
    const vis = () => document.hidden && pause();
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const start = () => {
    loadIcons();
    state.current = newState(apps.length);
    setCollected([]);
    setFinal(0);
    setMessage("Game started. Press Space or the up arrow to jump.");
    setPhaseBoth("run");
    stageRef.current?.focus({ preventScroll: true });
  };

  const togglePause = () => {
    if (phaseRef.current === "run") setPhaseBoth("paused");
    else if (phaseRef.current === "paused") {
      setPhaseBoth("run");
      stageRef.current?.focus({ preventScroll: true });
    }
  };

  const press = () => {
    const p = phaseRef.current;
    if (p === "run") jump(state.current!);
    else if (p === "paused") togglePause();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === " " || e.key === "ArrowUp" || e.key === "w") {
      // Space would scroll the page: only while the game has focus.
      e.preventDefault();
      if (e.repeat) return;
      if (phaseRef.current === "ready" || phaseRef.current === "over") start();
      else press();
    } else if ((e.key === "p" || e.key === "Escape") && (phaseRef.current === "run" || phaseRef.current === "paused")) {
      e.preventDefault();
      togglePause();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.key === " " || e.key === "ArrowUp" || e.key === "w") release(state.current!);
  };

  const shelf = collected.slice(-8).reverse();

  return (
    <div className="grid gap-8">
      <div ref={deviceRef} className="ad-device mx-auto w-full" data-full={full ? "" : undefined}>
        <div className="ad-phone">
          <div
            ref={stageRef}
            tabIndex={0}
            role="group"
            aria-roledescription="game"
            aria-label="App Dash. Space or the up arrow to jump, hold for a higher jump; P to pause."
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            className="ad-stage"
            data-phase={phase}
          >
            <div
              ref={screenRef}
              className="ad-screen"
              onPointerDown={(e) => {
                if (phaseRef.current !== "run") return;
                e.preventDefault();
                press();
              }}
              onPointerUp={() => release(state.current!)}
            >
              <canvas ref={canvasRef} className="ad-canvas" aria-hidden="true" />

              {canFull && (
                <button
                  type="button"
                  className="ad-pause ad-full"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={toggleFull}
                  aria-label={full ? "Exit full screen" : "Full screen"}
                >
                  {full ? <Minimize2 className="size-3.5" aria-hidden="true" /> : <Maximize2 className="size-3.5" aria-hidden="true" />}
                </button>
              )}

              {(phase === "run" || phase === "paused") && (
                <button
                  type="button"
                  className="ad-pause"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={togglePause}
                  aria-label={phase === "run" ? "Pause" : "Resume"}
                >
                  {phase === "run" ? <Pause className="size-3.5" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
                </button>
              )}

              {phase !== "run" && (
                <div className="ad-overlay">
                  {phase === "ready" && (
                    <>
                      <p className="ad-kicker">Mini game</p>
                      <h3 className="ad-title">App Dash</h3>
                      <p className="ad-sub">Jump the bugs, collect my apps.</p>
                      <button type="button" onClick={start} className="ad-btn">
                        <Play className="size-3.5" aria-hidden="true" />
                        Play
                      </button>
                      <p className="ad-hint">Tap or Space to jump · hold for higher</p>
                    </>
                  )}
                  {phase === "paused" && (
                    <>
                      <h3 className="ad-title">Paused</h3>
                      <button type="button" onClick={togglePause} className="ad-btn">
                        <Play className="size-3.5" aria-hidden="true" />
                        Resume
                      </button>
                    </>
                  )}
                  {phase === "over" && (
                    <>
                      <p className="ad-kicker">Bug got you</p>
                      <h3 className="ad-title">
                        <span className="sr-only">Score </span>
                        {final}
                      </h3>
                      <p className="ad-sub">
                        {collected.length} app{collected.length === 1 ? "" : "s"} collected
                        {best !== null && final >= best && final > 0 ? " · new best!" : ""}
                      </p>
                      <button type="button" onClick={start} className="ad-btn">
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Play again
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="ad-card flex gap-4">
          <span className="ad-avatar">
            {profile.portrait ? (
              <Image src={profile.portrait} alt="" width={112} height={112} sizes="56px" className="size-full" />
            ) : (
              <span aria-hidden="true">{profile.name.split(" ").map((w) => w[0]).join("")}</span>
            )}
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight">{profile.name}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {profile.role} · {profile.company} · {profile.city}
            </p>
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Core stack">
              {profile.stack.map((t) => (
                <li key={t} className="ad-chip">
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="#contact" className="ad-btn">
                Get in touch
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </a>
              <a href="#projects" className="ad-btn ad-btn-ghost">
                See all apps
              </a>
            </div>
          </div>
        </div>

        <div className="ad-card">
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Best", value: best ?? "–" },
              { label: "Apps live", value: profile.liveCount },
              { label: "Since", value: profile.since },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mono-label uppercase text-muted-foreground">{s.label}</dt>
                <dd className="font-mono text-2xl font-semibold text-accent">{s.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mono-label mt-4 uppercase text-muted-foreground">
            Apps collected · {collected.length}/{apps.length}
          </p>
          {shelf.length ? (
            <ul className="ad-shelf mt-2" aria-label="Apps collected">
              {shelf.map((i) => (
                <li key={apps[i].slug}>
                  <Link href={`/works/${apps[i].slug}`} title={apps[i].title} className="ad-shelf-item">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already an optimised URL from getImageProps */}
                    <img src={apps[i].icon} alt="" width={40} height={40} />
                    <span className="sr-only">{apps[i].title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Every app icon you grab lands here, with a link to its case study.
            </p>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
