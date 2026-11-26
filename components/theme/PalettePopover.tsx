"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Palette } from "lucide-react";
import { ACCENTS, ACCENT_KEYS, type Accent } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { setAccent, useAccent, useColorMode } from "./useTheme";
import { themeButtonClass } from "./ThemeToggle";

const panelMotion = {
  initial: { opacity: 0, y: 14, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 14, scale: 0.96 },
  transition: { duration: 0.16 },
};

/**
 * Palette button + accent picker (6 swatches). Desktop: popover under the
 * button that closes when focus leaves it. Below md: a modal bottom sheet
 * (role=dialog) with a blurred backdrop, portaled to body, that keeps Tab
 * inside the swatches. Escape / outside click close it and return focus to the
 * button; arrow keys move between swatches.
 */
export function PalettePopover({ className, sheet: forceSheet = false }: { className?: string; sheet?: boolean }) {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const accent = useAccent();
  const mode = useColorMode();
  const id = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }, []);

  const toggle = () => {
    if (!open) setSheet(forceSheet || window.matchMedia("(max-width: 767px)").matches);
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (wrapRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      close(false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onPointer);
    const raf = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    });
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer);
      cancelAnimationFrame(raf);
    };
  }, [open, close]);

  // Popover: focus moving anywhere outside the button + panel closes it
  // (React focus events bubble through the sheet's portal too).
  const onBlur = (e: React.FocusEvent) => {
    if (!open) return;
    const next = e.relatedTarget as Node | null;
    if (!next || wrapRef.current?.contains(next) || panelRef.current?.contains(next)) return;
    close(false);
  };

  const onPanelKey = (e: React.KeyboardEvent) => {
    const btns = Array.from(panelRef.current?.querySelectorAll("button") ?? []);
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    const n = btns.length;
    // Modal sheet: Tab / Shift+Tab wrap within the swatches.
    if (sheet && e.key === "Tab") {
      e.preventDefault();
      btns[(i + (e.shiftKey ? -1 : 1) + n) % n]?.focus();
      return;
    }
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? n - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    e.preventDefault();
    btns[next]?.focus();
  };

  const choose = (key: Accent) => {
    setAccent(key);
    close();
  };

  const swatches = ACCENT_KEYS.map((key) => (
    <button
      key={key}
      type="button"
      onClick={() => choose(key)}
      className={cn(
        "size-11 rounded-full transition-transform hover:scale-110 active:scale-95 md:size-7",
        accent === key && "ring-2 ring-primary ring-offset-2 ring-offset-card",
      )}
      style={{ backgroundColor: `hsl(${ACCENTS[key][mode]})` }}
      title={ACCENTS[key].name}
      aria-label={ACCENTS[key].name}
      aria-pressed={accent === key}
    />
  ));

  const panel = (
    <m.div
      key="panel"
      ref={panelRef}
      id={id}
      role={sheet ? "dialog" : "group"}
      aria-modal={sheet || undefined}
      aria-label="Accent color"
      data-palette-layer=""
      onKeyDown={onPanelKey}
      {...panelMotion}
      className={
        sheet
          ? "fixed inset-x-0 bottom-24 z-[70] mx-auto grid w-fit grid-cols-6 gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xl max-[379px]:grid-cols-3"
          : "absolute right-0 top-full z-[70] mt-2 flex gap-2 rounded-lg border border-border bg-card p-3 shadow-xl"
      }
    >
      {swatches}
    </m.div>
  );

  return (
    <div ref={wrapRef} onBlur={onBlur} className={cn("relative flex items-center", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        className={themeButtonClass}
        aria-label="Choose accent color"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
      >
        <Palette className="size-4" aria-hidden="true" />
      </button>
      {sheet ? (
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <m.div
                key="backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="fixed inset-0 z-[65] bg-background/50 backdrop-blur-[2px]"
                aria-hidden="true"
                data-palette-layer=""
              />
            )}
            {open && panel}
          </AnimatePresence>,
          document.body,
        )
      ) : (
        <AnimatePresence>{open && panel}</AnimatePresence>
      )}
    </div>
  );
}
