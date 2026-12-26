"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { NAV_OFFSET, scrollToSection } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { ByteBot, type ByteMood } from "./ByteBot";
import { GUIDE_NAME, type GuideStop, type LiveFact } from "./guide-stops";
import "./robot-guide.css";

const PREFS_KEY = "yb-guide";
const INTRO_DELAY = 2500;
const TYPE_MS = 22;
const AUTOPLAY_MS = 6000;
const HOME_GAP = { right: 24, bottom: 24 };
const MOBILE = 640;

type Prefs = {
  hidden: boolean;
  introSeen: boolean;
  muted: boolean;
  pos: { x: number; y: number } | null;
};
const DEFAULT_PREFS: Prefs = {
  hidden: false,
  introSeen: false,
  muted: false,
  pos: null,
};
type Mode = "closed" | "menu" | "tour" | "paused";
type Point = { x: number; y: number };

function readPrefs(): Prefs {
  try {
    return {
      ...DEFAULT_PREFS,
      ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}"),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const noop = () => () => {};
/** Motion preference as an external store: the OS setting plus the site's pause switch. */
function subscribeMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion"],
  });
  return () => {
    mq.removeEventListener("change", cb);
    mo.disconnect();
  };
}
const motionOff = () =>
  document.documentElement.dataset.motion === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const petSize = () => (window.innerWidth < MOBILE ? 56 : 72);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Byte's resting spot: where the visitor last dropped it, else the bottom right corner. */
function homePoint(saved: Prefs["pos"]): Point {
  const s = petSize();
  if (saved) {
    return {
      x: clamp(saved.x * window.innerWidth, 8, window.innerWidth - s - 8),
      y: clamp(saved.y * window.innerHeight, 72, window.innerHeight - s - 8),
    };
  }
  return {
    x: window.innerWidth - s - HOME_GAP.right,
    y: window.innerHeight - s - HOME_GAP.bottom,
  };
}

// ── Sound: tiny synthesized blips, only after the visitor has clicked Byte ──
let audio: AudioContext | null = null;
function unlockAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}
function tone(freqs: number[], dur: number, type: OscillatorType, gain: number) {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = type;
  freqs.forEach((f, i) => osc.frequency.setValueAtTime(f, t + (dur / freqs.length) * i));
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(audio.destination);
  osc.start(t);
  osc.stop(t + dur);
}
const blip = () => tone([660, 990], 0.12, "sine", 0.05);
const purr = () => tone([220, 260, 230, 280, 240, 300], 0.6, "triangle", 0.04);

/** Wall clock as an external store, ticking every 30 s (0 on the server, where nothing renders). */
const CLOCK_MS = 30_000;
const subscribeClock = (cb: () => void) => {
  const id = setInterval(cb, CLOCK_MS);
  return () => clearInterval(id);
};
const readClock = () => Math.floor(Date.now() / CLOCK_MS) * CLOCK_MS;
const useClock = () => useSyncExternalStore(subscribeClock, readClock, () => 0);

function liveText(fact: LiveFact, now: number): string[] {
  if (fact.kind === "text") return [fact.text];
  if (fact.kind === "clock") {
    const d = new Date(now);
    const time = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        hourCycle: "h23",
      }).format(d),
    );
    const status =
      hour >= 10 && hour < 19
        ? "He's probably at his desk."
        : hour >= 19 && hour < 23
          ? "He's probably wrapping up for the day."
          : "He's probably asleep; he'll reply in the morning.";
    return [`It's ${time} in Surat right now.`, status];
  }
  if (fact.kind === "tenure") {
    const [y, m] = fact.since.split("-").map(Number);
    const d = new Date(now);
    const months = (d.getFullYear() - y) * 12 + (d.getMonth() + 1 - m);
    const yr = Math.floor(months / 12);
    const mo = months % 12;
    const span = [yr ? `${yr} yr` : "", mo ? `${mo} mo` : ""].filter(Boolean).join(" ") || "a month";
    return [`At ${fact.company} for ${span} and counting.`];
  }
  let best: string | null = null;
  try {
    best = sessionStorage.getItem("yb-dash-best");
  } catch {}
  return [best ? `Your best run: ${best}. Can you beat it?` : "No score yet this visit. Go set one!"];
}

/**
 * Byte, the robot guide (bottom right of the home page). It introduces
 * itself on the first visit, and on request walks the visitor through every
 * section: the page scrolls, Byte flies next to the section's heading and a
 * bubble types out what the section is, with a few live facts. Back, Next and
 * Auto-play move through the stops; scrolling yourself pauses the tour. Byte
 * can be dragged anywhere, gets happy when rubbed, can be muted or hidden
 * (both remembered), and moves without animation for reduced motion.
 */
export function RobotGuide({ stops }: { stops: GuideStop[] }) {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const still = useSyncExternalStore(subscribeMotion, motionOff, () => false);
  // Read on the client's first render; nothing is shown until mounted, so the server render (null) still matches.
  const [prefs, setPrefs] = useState<Prefs>(() => (typeof window === "undefined" ? DEFAULT_PREFS : readPrefs()));
  const [mode, setMode] = useState<Mode>("closed");
  const [stop, setStop] = useState(0);
  const [autoplay, setAutoplay] = useState(false);
  const [pos, setPos] = useState<Point | null>(null);
  const [tipPos, setTipPos] = useState<Point | null>(null);
  const [mood, setMood] = useState<ByteMood>("idle");
  const [typing, setTyping] = useState({ text: "", n: 0 });
  const [dragging, setDragging] = useState(false);
  const [sheet, setSheet] = useState(false);

  const petRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const modeRef = useRef<Mode>("closed");
  const prefsRef = useRef<Prefs>(prefs);
  const posRef = useRef<Point | null>(null);
  const anchorRef = useRef<string | null>(null);
  const drag = useRef<{
    sx: number;
    sy: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const rub = useRef({ acc: 0, last: 0 });
  const focusNext = useRef(false);
  const goToken = useRef(0);

  // Latest values for event handlers and timers (synced before the layout effects below read them).
  useLayoutEffect(() => {
    modeRef.current = mode;
    posRef.current = pos;
  });

  const savePrefs = useCallback((patch: Partial<Prefs>) => {
    const next = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const sound = (fn: () => void) => {
    if (!prefsRef.current.muted) fn();
  };

  const home = useCallback((): Point => homePoint(prefsRef.current.pos), []);

  /** Where Byte sits for a stop: just right of the section heading, or at the viewport's right edge. */
  const anchorPoint = useCallback(
    (id: string): Point => {
      const s = petSize();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < MOBILE) return home();
      const section = document.getElementById(id);
      const heading = section?.querySelector("h1, h2") ?? section;
      if (!heading) return home();
      const r = heading.getBoundingClientRect();
      // Long headings span the row: sit at the right edge, level with them.
      const x = r.right + 24 + s > vw - 24 ? vw - s - 32 : r.right + 24;
      const y = clamp(r.top + r.height / 2 - s / 2, 96, vh - s - 24);
      return { x, y };
    },
    [home],
  );

  /** Place the bubble beside Byte (desktop), or dock it as a bottom sheet with Byte on top (phones). */
  const placeTip = useCallback(() => {
    const tip = tipRef.current;
    const p = posRef.current;
    if (!tip || !p) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = petSize();
    if (vw < MOBILE) {
      setSheet(true);
      setTipPos(null);
      if (modeRef.current !== "closed") {
        const next = { x: vw - s - 16, y: vh - tip.offsetHeight - 12 - s + 10 };
        // Same object when unchanged, so this effect does not re-run itself.
        setPos((prev) => (prev && prev.x === next.x && prev.y === next.y ? prev : next));
      }
      return;
    }
    setSheet(false);
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const left = p.x + s / 2 > vw / 2 ? p.x - w - 14 : p.x + s + 14;
    setTipPos({
      x: clamp(left, 12, vw - w - 12),
      y: clamp(p.y - 24, 76, vh - h - 16),
    });
  }, []);

  // Byte starts at home once mounted.
  const [placed, setPlaced] = useState(false);
  if (mounted && !placed) {
    setPlaced(true);
    setPos(homePoint(prefs.pos));
  }

  // First visit: Byte introduces itself after a moment.
  useEffect(() => {
    if (!mounted) return;
    const p = prefsRef.current;
    if (p.hidden || p.introSeen) return;
    const t = setTimeout(() => {
      if (modeRef.current === "closed" && !prefsRef.current.hidden) {
        setMode("menu");
        setMood("talk");
        savePrefs({ introSeen: true });
      }
    }, INTRO_DELAY);
    return () => clearTimeout(t);
  }, [mounted, home, savePrefs]);

  // Keep Byte and the bubble on screen when the window changes size.
  useEffect(() => {
    if (!mounted) return;
    const onResize = () => {
      const id = anchorRef.current;
      setPos(id && modeRef.current === "tour" ? anchorPoint(id) : home());
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted, anchorPoint, home]);

  useLayoutEffect(() => {
    if (mode === "closed") return;
    // Measuring the bubble to place it is what a layout effect is for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    placeTip();
    const tip = tipRef.current;
    if (!tip) return;
    const ro = new ResizeObserver(placeTip);
    ro.observe(tip);
    return () => ro.disconnect();
  }, [mode, stop, pos, placeTip]);

  const message =
    mode === "tour"
      ? stops[stop].message
      : `Hi, I'm ${GUIDE_NAME}! Click me and I'll walk you around my boss Yuvraj's work.`;

  // Typewriter for the bubble text (instant without motion).
  const open = mode === "tour" || mode === "menu";
  useEffect(() => {
    if (!open || still) return;
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setTyping({ text: message, n });
      if (n === 1) setMood("talk");
      if (n >= message.length) {
        clearInterval(id);
        setMood((m) => (m === "talk" ? "idle" : m));
      }
    }, TYPE_MS);
    return () => clearInterval(id);
  }, [open, still, message]);

  const typed = still ? message.length : typing.text === message ? typing.n : 0;
  const done = typed >= message.length;

  // Move to a stop: scroll the section in, wait for the page to settle, fly over.
  const go = useCallback(
    (i: number) => {
      const target = stops[i];
      if (!target) return;
      const token = ++goToken.current;
      anchorRef.current = target.id;
      setStop(i);
      setMode("tour");
      setMood("fly");
      sound(blip);
      // Own scroll, cancelled by the next stop (lib/scroll's watchdog would keep pulling back to an
      // earlier section when Next is pressed quickly). Re-aims a few times if lazy content shifts it.
      const el = document.getElementById(target.id);
      if (!el) return;
      const behavior: ScrollBehavior = motionOff() ? "auto" : "smooth";
      const aim = () =>
        clamp(
          el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET,
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
      window.scrollTo({ top: aim(), behavior });
      let last = -1;
      let still = 0;
      let frames = 0;
      let retries = 0;
      const wait = () => {
        if (token !== goToken.current) return;
        frames++;
        if (window.scrollY === last) still++;
        else {
          still = 0;
          last = window.scrollY;
        }
        if (still >= 8 || frames > 240) {
          const t = aim();
          if (Math.abs(t - window.scrollY) > 4 && retries < 3 && frames <= 240) {
            retries++;
            still = 0;
            window.scrollTo({ top: t, behavior });
          } else {
            setPos(anchorPoint(target.id));
            return;
          }
        }
        requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    },
    [stops, anchorPoint],
  );

  const pauseTour = useCallback(() => {
    goToken.current++;
    setAutoplay(false);
    setMode("paused");
    setMood("idle");
    setPos(home());
  }, [home]);

  const close = useCallback(() => {
    goToken.current++;
    anchorRef.current = null;
    setAutoplay(false);
    setMode("closed");
    setMood("idle");
    setPos(home());
  }, [home]);

  // Scrolling by hand (wheel, touch, keys) pauses the tour: the visitor has taken over.
  useEffect(() => {
    if (mode !== "tour") return;
    const onKey = (e: KeyboardEvent) => {
      if (tipRef.current?.contains(e.target as Node)) return;
      if (["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End", " "].includes(e.key)) pauseTour();
    };
    window.addEventListener("wheel", pauseTour, { passive: true });
    window.addEventListener("touchmove", pauseTour, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", pauseTour);
      window.removeEventListener("touchmove", pauseTour);
      window.removeEventListener("keydown", onKey);
    };
  }, [mode, pauseTour]);

  // Escape closes the bubble from anywhere.
  useEffect(() => {
    if (mode === "closed") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        petRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, close]);

  // Auto-play: next stop a few seconds after the text has finished typing.
  useEffect(() => {
    if (!autoplay || mode !== "tour" || !done) return;
    if (stop >= stops.length - 1) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the tour reached its end
      setAutoplay(false);
      return;
    }
    const t = setTimeout(() => go(stop + 1), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [autoplay, mode, done, stop, stops.length, go]);

  // After "Show me around", keyboard focus moves to Next (the button pressed is gone).
  useEffect(() => {
    if (mode === "tour" && focusNext.current) {
      focusNext.current = false;
      nextRef.current?.focus({ preventScroll: true });
    }
  }, [mode]);

  // Eyes follow the pointer (fine pointers, motion allowed).
  useEffect(() => {
    if (!mounted || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = petRef.current;
        if (!el || motionOff()) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const len = Math.hypot(dx, dy) || 1;
        el.style.setProperty("--ex", `${((dx / len) * 2.4).toFixed(2)}px`);
        el.style.setProperty("--ey", `${((dy / len) * 2).toFixed(2)}px`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [mounted]);

  // ── Pointer: drag Byte anywhere, or rub it ──────────────────────────────
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pos || e.button !== 0) return;
    drag.current = {
      sx: e.clientX,
      sy: e.clientY,
      x: pos.x,
      y: pos.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (d) {
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (!d.moved && Math.hypot(dx, dy) < 6) return;
      if (!d.moved) {
        d.moved = true;
        setDragging(true);
        if (modeRef.current === "tour") pauseTour();
      }
      const s = petSize();
      setPos({
        x: clamp(d.x + dx, 8, window.innerWidth - s - 8),
        y: clamp(d.y + dy, 72, window.innerHeight - s - 8),
      });
      return;
    }
    if (e.pointerType !== "mouse") return;
    // Rub: lots of movement over Byte in a short time.
    const now = performance.now();
    const r = rub.current;
    if (now - r.last > 400) r.acc = 0;
    r.last = now;
    r.acc += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (r.acc > 260 && mood !== "happy") {
      r.acc = 0;
      setMood("happy");
      sound(purr);
      setTimeout(() => setMood((m) => (m === "happy" ? "idle" : m)), 1800);
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (d?.moved) {
      suppressClick.current = true;
      setDragging(false);
      const p = posRef.current;
      if (p)
        savePrefs({
          pos: { x: p.x / window.innerWidth, y: p.y / window.innerHeight },
        });
    }
  };
  const onPetClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    unlockAudio();
    if (modeRef.current === "closed") {
      setMode("menu");
      sound(blip);
    } else if (modeRef.current === "paused") {
      go(stop);
    } else {
      close();
    }
  };

  const startTour = () => {
    unlockAudio();
    focusNext.current = true;
    go(0);
  };

  const finish = (target: string) => {
    close();
    scrollToSection(target);
    // Land on the first field of the contact form, if there is one.
    setTimeout(() => {
      const field = document.getElementById(target)?.querySelector<HTMLElement>("input, textarea");
      field?.focus({ preventScroll: true });
    }, 900);
  };

  const now = useClock();

  if (!mounted || !pos) return null;

  if (prefs.hidden) {
    return (
      <button
        type="button"
        className="byte-recall"
        onClick={() => {
          savePrefs({ hidden: false });
          setPos(home());
        }}
        aria-label={`Bring ${GUIDE_NAME} back`}
        title={`Bring ${GUIDE_NAME} back`}
      >
        <ByteBot mood="idle" />
      </button>
    );
  }

  const current = stops[stop];
  const facts = mode === "tour" ? current.live.flatMap((f) => liveText(f, now)) : [];
  const muteButton = (
    <button
      type="button"
      className="byte-icon-btn"
      aria-pressed={!prefs.muted}
      aria-label={prefs.muted ? `Unmute ${GUIDE_NAME}` : `Mute ${GUIDE_NAME}`}
      title={prefs.muted ? `Unmute ${GUIDE_NAME}` : `Mute ${GUIDE_NAME}`}
      onClick={() => {
        unlockAudio();
        savePrefs({ muted: !prefs.muted });
      }}
    >
      {prefs.muted ? (
        <VolumeX className="size-3.5" aria-hidden="true" />
      ) : (
        <Volume2 className="size-3.5" aria-hidden="true" />
      )}
    </button>
  );

  return (
    <>
      <button
        ref={petRef}
        type="button"
        className="byte-pet"
        data-dragging={dragging ? "" : undefined}
        data-mood={mood}
        style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
        aria-label={`${GUIDE_NAME}, the site guide${mode === "closed" ? ": open" : ": close"}`}
        aria-expanded={mode !== "closed"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onPetClick}
      >
        <ByteBot mood={mood} />
      </button>

      {mode !== "closed" && (
        <div
          ref={tipRef}
          role="dialog"
          aria-label={GUIDE_NAME}
          className={cn("byte-tip", sheet && "byte-tip-sheet")}
          style={tipPos ? { left: tipPos.x, top: tipPos.y } : undefined}
          data-mode={mode}
        >
          {mode === "paused" ? (
            <div className="flex items-center gap-2 p-3">
              <p className="text-sm font-semibold">
                Tour paused at {stop + 1}/{stops.length}
              </p>
              <button type="button" className="byte-btn ml-auto" onClick={() => go(stop)}>
                <Play className="size-3.5" aria-hidden="true" />
                Resume
              </button>
              <button type="button" className="byte-icon-btn" onClick={close} aria-label="Close the tour">
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="p-4">
              {mode === "tour" && (
                <div className="mb-2 flex items-center gap-2">
                  <p className="text-xs">
                    <span className="font-bold text-accent">{GUIDE_NAME}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · Stop {stop + 1} of {stops.length}
                    </span>
                  </p>
                  <span className="ml-auto flex gap-1.5">
                    {muteButton}
                    <button type="button" className="byte-icon-btn" onClick={close} aria-label="Close the tour">
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </span>
                </div>
              )}

              <p className="byte-text">
                <span className="sr-only">{message}</span>
                <span aria-hidden="true" className="byte-type">
                  <span className="byte-type-ghost">{message}</span>
                  <span className="byte-type-live">
                    {message.slice(0, typed)}
                    {!done && <span className="byte-caret" />}
                  </span>
                </span>
              </p>

              {mode === "menu" && (
                <>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Psst: rub me to make me happy, or drag me anywhere.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" className="byte-btn" onClick={startTour}>
                      Show me around
                    </button>
                    {muteButton}
                    <button
                      type="button"
                      className="ml-auto text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      onClick={() => {
                        close();
                        savePrefs({ hidden: true });
                      }}
                    >
                      Hide {GUIDE_NAME}
                    </button>
                  </div>
                </>
              )}

              {mode === "tour" && (
                <>
                  {facts.length > 0 && (
                    <div className="byte-live">
                      <p className="byte-live-label">
                        <span className="byte-live-dot" aria-hidden="true" />
                        Live
                      </p>
                      {facts.map((f) => (
                        <p key={f}>{f}</p>
                      ))}
                    </div>
                  )}
                  <ol className="byte-progress" aria-hidden="true">
                    {stops.map((s, i) => (
                      <li key={s.id} data-on={i <= stop ? "" : undefined} />
                    ))}
                  </ol>
                  {/* Wraps rather than overflow; the last stop drops Auto-play for its wider call to action. */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="byte-btn byte-btn-ghost"
                      onClick={() => go(stop - 1)}
                      disabled={stop === 0}
                    >
                      <ChevronLeft className="size-3.5" aria-hidden="true" />
                      Back
                    </button>
                    {!current.cta && (
                      <button
                        type="button"
                        className="byte-btn byte-btn-ghost"
                        aria-pressed={autoplay}
                        onClick={() => setAutoplay((a) => !a)}
                      >
                        {autoplay ? (
                          <Pause className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="size-3.5" aria-hidden="true" />
                        )}
                        {autoplay ? "Pause" : "Auto-play"}
                      </button>
                    )}
                    {current.cta ? (
                      <button
                        ref={nextRef}
                        type="button"
                        className="byte-btn ml-auto"
                        onClick={() => finish(current.cta!.target)}
                      >
                        {current.cta.label}
                      </button>
                    ) : (
                      <button ref={nextRef} type="button" className="byte-btn ml-auto" onClick={() => go(stop + 1)}>
                        Next
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {mode === "tour" && (
        <p className="sr-only" aria-live="polite">
          {`Stop ${stop + 1} of ${stops.length}. ${current.message}`}
        </p>
      )}
    </>
  );
}
