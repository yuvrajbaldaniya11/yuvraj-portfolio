"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import Image from "next/image";
import { ArrowRight, Check, Flame, Images, RotateCcw, Sparkles, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { QuizApp, QuizFact, QuizPool, QuizScreen } from "./quiz-data";
import "./app-quiz.css";

// Eight rounds: five "which app is this?" from real screens, three about me.
// Live apps get two of the five app rounds, so the work people can install shows up.
const ORDER = ["app", "app", "fact", "app", "app", "fact", "app", "fact"] as const;
const LIVE_ROUNDS = 2;
const POINTS = 100;
const STREAK_BONUS = 20;
const BEST_KEY = "yb-quiz-best";

export type QuizProfile = {
  name: string;
  firstName: string;
  role: string;
  portrait: string | null;
  company: string;
  city: string;
  since: number;
  liveCount: number;
  appCount: number;
  /** A few core technologies, shown on the result card. */
  stack: string[];
};

type Round = {
  kind: "app" | "fact";
  prompt: string;
  options: string[];
  answer: string;
  note: string;
  screen?: QuizScreen;
};

function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function appRound(app: QuizApp, pool: QuizApp[]): Round {
  const families = new Set([app.family]);
  const others: string[] = [];
  for (const o of shuffle(pool)) {
    if (others.length === 3) break;
    if (families.has(o.family)) continue;
    families.add(o.family);
    others.push(o.title);
  }
  return {
    kind: "app",
    prompt: "Which of my apps is this?",
    options: shuffle([app.title, ...others]),
    answer: app.title,
    note: app.tagline,
    screen: app.screens[Math.floor(Math.random() * app.screens.length)],
  };
}

const factRound = (f: QuizFact): Round => ({
  kind: "fact",
  prompt: f.question,
  options: shuffle(f.options),
  answer: f.answer,
  note: f.note,
});

function buildRounds({ apps, facts }: QuizPool): Round[] {
  const live = shuffle(apps.filter((a) => a.live)).slice(0, LIVE_ROUNDS);
  const rest = shuffle(apps.filter((a) => !live.includes(a)));
  const picked = shuffle([...live, ...rest.slice(0, ORDER.filter((k) => k === "app").length - live.length)]);
  const askedFacts = shuffle(facts);
  let a = 0;
  let f = 0;
  return ORDER.flatMap((kind) => {
    if (kind === "app" && picked[a]) return [appRound(picked[a++], apps)];
    if (kind === "fact" && askedFacts[f]) return [factRound(askedFacts[f++])];
    return [];
  });
}

function rank(correct: number, total: number) {
  const r = correct / total;
  if (r === 1) return { title: "Perfect run", line: "You know my work inside out. Let's build something together." };
  if (r >= 0.75) return { title: "Insider", line: "You clearly scrolled the whole page. Thanks for looking around." };
  if (r >= 0.4) return { title: "Getting there", line: "Have a look at the apps above, then try for a perfect run." };
  return { title: "New here", line: "Welcome! The apps above are a good place to start." };
}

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

type Phase = "start" | "play" | "done";

/**
 * "Guess the App": a short quiz played inside a phone. Each round shows a real
 * screen from one of the owner's apps (or a question about the owner), four
 * answers, and the right one once picked; the last screen is a profile card
 * with links to the work and the contact form. No timer (WCAG 2.2.1). Rounds
 * are drawn on Play, so the server render is the start screen only.
 */
export function AppQuiz({ pool, profile }: { pool: QuizPool; profile: QuizProfile }) {
  const [phase, setPhase] = useState<Phase>("start");
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [message, setMessage] = useState("");
  const best = useSyncExternalStore(subscribe, getBest, () => null);

  const promptRef = useRef<HTMLHeadingElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  // Move focus only after a player action, never on the first render.
  const acted = useRef(false);

  const round = rounds[index];
  const total = rounds.length || ORDER.length;
  const answered = picked !== null;

  useEffect(() => {
    if (!acted.current) return;
    if (phase === "done") resultRef.current?.focus();
    else if (phase === "play") (answered ? nextRef.current : promptRef.current)?.focus({ preventScroll: true });
  }, [phase, index, answered]);

  const start = () => {
    acted.current = true;
    const next = buildRounds(pool);
    setRounds(next);
    setIndex(0);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setCorrect(0);
    setNewBest(false);
    setPhase("play");
    setMessage(`Round 1 of ${next.length}. ${next[0]?.prompt ?? ""}`);
  };

  const pick = (option: string) => {
    if (!round || answered) return;
    setPicked(option);
    if (option === round.answer) {
      const s = streak + 1;
      const gained = POINTS + STREAK_BONUS * (s - 1);
      setStreak(s);
      setCorrect((c) => c + 1);
      setScore((v) => v + gained);
      setMessage(`Correct, ${round.answer}. Plus ${gained} points.${s > 1 ? ` Streak of ${s}.` : ""}`);
    } else {
      setStreak(0);
      setMessage(`Not quite. The answer is ${round.answer}.`);
    }
  };

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      setPicked(null);
      setMessage(`Round ${index + 2} of ${rounds.length}. ${rounds[index + 1].prompt}`);
      return;
    }
    const isBest = score > 0 && (best === null || score > best);
    if (isBest) writeBest(score);
    setNewBest(isBest);
    setPhase("done");
    setMessage(`Finished: ${correct} of ${rounds.length} right, ${score} points.${isBest ? " New best score." : ""}`);
  };

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-20">
      <div className="max-w-xl">
        <p className="mono-label mb-3 inline-flex items-center gap-2 uppercase text-accent max-lg:hidden">
          <Sparkles className="size-4" aria-hidden="true" />
          Mini game
        </p>
        {/* On phones the game's own start screen says this, so it is kept for screen readers only. */}
        <h3 className="mb-3 text-2xl font-bold max-lg:sr-only md:text-3xl">Guess the App</h3>
        <p className="mb-6 text-muted-foreground max-lg:sr-only">
          {ORDER.length} quick rounds. Name my apps from their real screens, answer a few questions about me, and keep a
          streak going for bonus points.
        </p>
        <dl className="mx-auto grid max-w-sm grid-cols-3 gap-3 text-center lg:mx-0">
          {[
            { label: "Rounds", value: ORDER.length },
            { label: "Apps in play", value: pool.apps.length },
            { label: "Best score", value: best ?? "–" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col-reverse rounded-xl border border-border bg-card px-2 py-3">
              <dt className="mono-label mt-1 uppercase text-muted-foreground">{s.label}</dt>
              <dd className="font-mono text-2xl font-semibold text-accent">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="aq-device mx-auto">
        <div className="phone">
          <div className="phone-screen aq-screen" data-phase={phase}>
            <div className="aq-status" aria-hidden="true">
              <span>9:41</span>
              <span className="aq-island" />
              <span className="aq-status-icons">
                <i />
                <i />
                <i />
              </span>
            </div>

            {phase === "start" && (
              <div className="aq-start">
                <Avatar profile={profile} size={92} />
                <p className="mt-4 text-xs font-medium text-muted-foreground">Hi, I&apos;m {profile.firstName}</p>
                <h4 className="mt-1 text-2xl font-bold leading-tight">Guess the App</h4>
                <p className="mt-2 text-balance text-xs leading-relaxed text-muted-foreground">
                  {profile.role}. How well do you know my work?
                </p>
                <ul className="aq-chips mt-4" aria-label="About me">
                  <li>{profile.city}</li>
                  <li>Since {profile.since}</li>
                  <li>{profile.liveCount} live apps</li>
                </ul>
                <ul className="aq-how" aria-label="How to play">
                  <li>
                    <Images className="size-4" aria-hidden="true" />
                    <span>Real screens from my apps</span>
                  </li>
                  <li>
                    <UserRound className="size-4" aria-hidden="true" />
                    <span>A few questions about me</span>
                  </li>
                  <li>
                    <Flame className="size-4" aria-hidden="true" />
                    <span>Streaks give bonus points</span>
                  </li>
                </ul>
                <button type="button" onClick={start} className="aq-primary mt-auto">
                  Play
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
                <p className="mt-2 text-[0.65rem] text-muted-foreground">
                  {best !== null ? `Your best: ${best} points` : `${ORDER.length} rounds · no timer`}
                </p>
              </div>
            )}

            {phase === "play" && round && (
              <div className="aq-play">
                <div className="aq-top">
                  <span className="font-mono text-[0.7rem] font-semibold">
                    <span className="sr-only">Round </span>
                    {index + 1}
                    <span className="text-muted-foreground">/{total}</span>
                  </span>
                  <span className="aq-streak" data-on={streak > 1 ? "" : undefined}>
                    <Flame className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">Streak </span>
                    {streak}
                  </span>
                  <span className="aq-score">
                    <span className="sr-only">Score </span>
                    {score}
                  </span>
                </div>
                <ol className="aq-progress" aria-hidden="true">
                  {rounds.map((_, k) => (
                    <li key={k} data-state={k < index ? "done" : k === index ? "now" : undefined} />
                  ))}
                </ol>

                <div className="aq-card" key={index}>
                  {round.kind === "app" && round.screen ? (
                    <div className="aq-shot">
                      <Image
                        src={round.screen.src}
                        alt={round.screen.alt}
                        width={round.screen.width}
                        height={round.screen.height}
                        sizes="300px"
                        className="size-full"
                      />
                    </div>
                  ) : (
                    <div className="aq-fact">
                      {!answered && <Avatar profile={profile} size={44} />}
                      <span className="mono-label mt-3 uppercase text-accent">About me</span>
                      <h4 ref={promptRef} tabIndex={-1} className="aq-prompt mt-1 text-center">
                        {round.prompt}
                      </h4>
                    </div>
                  )}
                  {answered && (
                    <div className="aq-reveal" data-kind={round.kind} data-right={picked === round.answer ? "" : undefined}>
                      <p className="flex items-center gap-1.5 text-xs font-bold">
                        {picked === round.answer ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          <X className="size-3.5" aria-hidden="true" />
                        )}
                        {picked === round.answer ? "Correct!" : "Not quite"}
                      </p>
                      <p className="mt-0.5 text-[0.7rem] leading-snug">
                        <strong>{round.answer}</strong>
                        {round.kind === "app" ? ` · ${round.note}` : `. ${round.note}`}
                      </p>
                    </div>
                  )}
                </div>

                {round.kind === "app" && (
                  <h4 ref={promptRef} tabIndex={-1} className="aq-prompt">
                    {round.prompt}
                  </h4>
                )}
                <ul className={cn("aq-options", round.kind === "app" && "aq-options-grid")} aria-label="Answers">
                  {round.options.map((o) => {
                    const state = !answered
                      ? undefined
                      : o === round.answer
                        ? "right"
                        : o === picked
                          ? "wrong"
                          : "out";
                    return (
                      <li key={o}>
                        <button
                          type="button"
                          onClick={() => pick(o)}
                          aria-disabled={answered || undefined}
                          data-state={state}
                          className="aq-option"
                        >
                          <span className="line-clamp-2">{o}</span>
                          {state === "right" && (
                            <>
                              <Check className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="sr-only">, correct answer</span>
                            </>
                          )}
                          {state === "wrong" && (
                            <>
                              <X className="size-3.5 shrink-0" aria-hidden="true" />
                              <span className="sr-only">, your answer</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="aq-footer">
                  {answered ? (
                    <button ref={nextRef} type="button" onClick={next} className="aq-primary">
                      {index + 1 < rounds.length ? "Next" : "See my score"}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <p className="text-center text-[0.65rem] text-muted-foreground">
                      {streak > 1 ? `Streak ×${streak}: next right answer +${POINTS + STREAK_BONUS * streak}` : "Pick an answer"}
                    </p>
                  )}
                </div>
              </div>
            )}

            {phase === "done" && (
              <Result
                profile={profile}
                score={score}
                correct={correct}
                total={rounds.length}
                newBest={newBest}
                onAgain={start}
                headingRef={resultRef}
              />
            )}
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {message}
      </p>
    </div>
  );
}

function Avatar({ profile, size }: { profile: QuizProfile; size: number }) {
  return (
    <span className="aq-avatar" style={{ width: size, height: size }}>
      {profile.portrait ? (
        <Image src={profile.portrait} alt="" width={size * 2} height={size * 2} sizes={`${size}px`} className="size-full" />
      ) : (
        <span aria-hidden="true">{profile.name.split(" ").map((w) => w[0]).join("")}</span>
      )}
    </span>
  );
}

function Result({
  profile,
  score,
  correct,
  total,
  newBest,
  onAgain,
  headingRef,
}: {
  profile: QuizProfile;
  score: number;
  correct: number;
  total: number;
  newBest: boolean;
  onAgain: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const r = rank(correct, total);
  return (
    <div className="aq-done">
      <p className="mono-label uppercase text-muted-foreground">Your score</p>
      <p className="font-mono text-4xl font-bold text-accent">{score}</p>
      <p className="text-xs text-muted-foreground">
        {correct} of {total} right{newBest ? " · new best!" : ""}
      </p>
      <h4 ref={headingRef} tabIndex={-1} className="mt-2 text-lg font-bold outline-none">
        {r.title}
      </h4>
      <p className="text-balance text-[0.7rem] leading-snug text-muted-foreground">{r.line}</p>

      <div className="aq-profile">
        <Avatar profile={profile} size={48} />
        <div className="min-w-0 text-left">
          <p className="truncate text-sm font-bold">{profile.name}</p>
          <p className="text-[0.65rem] leading-snug text-muted-foreground">
            React Native developer · {profile.company} · {profile.city}
          </p>
          <p className="mt-1 font-mono text-[0.6rem] text-accent">
            {profile.liveCount} live · {profile.appCount} apps & projects
          </p>
        </div>
      </div>

      <p className="mono-label mt-4 text-[0.65rem] uppercase text-muted-foreground">What I build with</p>
      <ul className="aq-chips mt-2" aria-label="What I build with">
        {profile.stack.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <div className="mt-auto grid w-full gap-2">
        <a href="#contact" className="aq-primary">
          Get in touch
          <ArrowRight className="size-4" aria-hidden="true" />
        </a>
        <div className="grid grid-cols-2 gap-2">
          <a href="#projects" className="aq-secondary">
            See my apps
          </a>
          <button type="button" onClick={onAgain} className="aq-secondary">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Play again
          </button>
        </div>
      </div>
    </div>
  );
}
