"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import * as m from "motion/react-m";
import { BrainCircuit } from "lucide-react";
import { cn } from "@/lib/utils";

// Reference mechanics: 4×4 board (8 pairs), moves, matched count, best score
// for the session, 800ms before a mismatch flips back, Reset / Play Again.
const BEST_KEY = "yb-memory-best";
const MISMATCH_MS = 800;

/** One card face: its name and its (server-rendered) icon. */
export type MemoryFace = { label: string; icon: ReactNode };

type Card = { id: number; face: number };

const ordered = (pairs: number): Card[] => Array.from({ length: pairs * 2 }, (_, i) => ({ id: i, face: i % pairs }));

function shuffled(pairs: number): Card[] {
  const deck = ordered(pairs);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Session best score: sessionStorage behind a tiny external store (no hydration mismatch).
const listeners = new Set<() => void>();
function readBest(): number | null {
  try {
    const v = sessionStorage.getItem(BEST_KEY);
    return v ? Number.parseInt(v, 10) : null;
  } catch {
    return null;
  }
}
let memoryBest: number | null = null;
function writeBest(v: number | null) {
  memoryBest = v;
  try {
    if (v === null) sessionStorage.removeItem(BEST_KEY);
    else sessionStorage.setItem(BEST_KEY, String(v));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getBest = () => readBest() ?? memoryBest;

/**
 * Memory flip cards with tech-stack faces. Cards are buttons; results go to a
 * polite live region. The faces (icons) are rendered on the server and passed
 * in, so the brand glyph paths stay out of this client bundle.
 */
export function MemoryGame({ faces }: { faces: MemoryFace[] }) {
  const pairs = faces.length;
  const [deck, setDeck] = useState<Card[]>(() => ordered(pairs));
  const [dealt, setDealt] = useState(false);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("");
  // Whether the finished game beat the previous best. Captured at the win,
  // because `best` is updated to equal `moves` right after it.
  const [newBest, setNewBest] = useState(false);
  const best = useSyncExternalStore(subscribe, getBest, () => null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const won = matched.length === deck.length;
  const label = (c: Card) => faces[c.face].label;

  const flip = (index: number) => {
    // Cards are dealt face-down in a fixed order (SSR-safe); shuffle on the first flip.
    const cards = dealt ? deck : shuffled(pairs);
    if (!dealt) {
      setDeck(cards);
      setDealt(true);
    }
    if (open.includes(index) || matched.includes(index) || open.length >= 2) return;
    const next = [...open, index];
    setOpen(next);
    if (next.length < 2) {
      setMessage(`${label(cards[index])}.`);
      return;
    }
    const count = moves + 1;
    setMoves(count);
    const [a, b] = next;
    if (cards[a].face === cards[b].face) {
      const done = [...matched, a, b];
      setMatched(done);
      setOpen([]);
      if (done.length === cards.length) {
        const isBest = best === null || count < best;
        if (isBest) writeBest(count);
        setNewBest(isBest);
        setMessage(`All ${pairs} pairs matched in ${count} moves.${isBest ? " New best score for this session." : ""}`);
      } else {
        setMessage(`Match: ${label(cards[a])}. ${done.length / 2} of ${pairs} pairs found.`);
      }
    } else {
      setMessage(`${label(cards[b])}. No match, cards turn back over.`);
      timer.current = setTimeout(() => setOpen([]), MISMATCH_MS);
    }
  };

  const reset = () => {
    clearTimeout(timer.current);
    setDeck(shuffled(pairs));
    setDealt(true);
    setNewBest(false);
    setOpen([]);
    setMatched([]);
    setMoves(0);
    setMessage("New game. All cards are face down.");
  };

  const stats = [
    { value: moves, label: "Moves" },
    { value: `${matched.length / 2}/${pairs}`, label: "Matched" },
    ...(best !== null ? [{ value: best, label: "Best (Session)" }] : []),
  ];

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-card p-6">
      <div className="mb-6 text-center">
        <h3 className="mb-2 inline-flex items-center gap-2 text-2xl font-bold">
          <BrainCircuit className="size-6 text-accent" aria-hidden="true" />
          Memory Flip Cards
        </h3>
        <p className="mb-4 text-sm text-muted-foreground">Flip two cards at a time and match the pairs.</p>
        <dl className="mb-4 flex justify-center gap-4 text-center">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="text-2xl font-bold text-accent">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ul className="mb-6 grid grid-cols-4 gap-3" aria-label="Cards">
        {deck.map((c, i) => {
          const isMatched = matched.includes(i);
          const shown = isMatched || open.includes(i);
          return (
            // Keyed by position, not card id: a shuffle (first flip, Reset, Play
            // Again) only changes each button's face and label, so keyboard
            // focus stays on the card the user just flipped.
            <li key={i}>
              <button
                type="button"
                onClick={() => flip(i)}
                aria-disabled={isMatched || undefined}
                aria-label={`Card ${i + 1}: ${shown ? `${label(c)}${isMatched ? ", matched" : ""}` : "face down"}`}
                className={cn(
                  "flex aspect-square w-full items-center justify-center rounded-lg text-lg transition-all duration-200 hover:scale-105 active:scale-95",
                  shown ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:bg-secondary/80",
                  isMatched && "ring-2 ring-primary/50",
                )}
              >
                {shown ? faces[c.face].icon : <span aria-hidden="true">?</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="sr-only" aria-live="polite">
        {message}
      </p>

      {won && (
        <m.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-4 rounded-lg border border-primary/30 bg-primary/10 p-4 text-center"
        >
          <p className="mb-2 text-lg font-bold text-accent">You won!</p>
          <p className="mb-2 text-sm text-muted-foreground">Completed in {moves} moves</p>
          {newBest && <p className="text-xs font-bold text-accent">New best score (session)</p>}
        </m.div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="btn-push flex-1 rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground transition-all hover:bg-primary/90"
        >
          {won ? "Play Again" : "Reset"}
        </button>
        {best !== null && (
          <button
            type="button"
            onClick={() => writeBest(null)}
            className="btn-push rounded-lg bg-secondary px-4 py-3 text-sm font-semibold text-secondary-foreground transition-all hover:bg-secondary/80"
          >
            Reset Best
          </button>
        )}
      </div>
    </div>
  );
}
