"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { ArrowUp } from "lucide-react";
import { scrollToTop } from "@/lib/scroll";

/** Square card button (bottom-right) that pops in after 300px of scroll and scrolls to top. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <m.button
          type="button"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => {
            scrollToTop();
            document.getElementById("main")?.focus({ preventScroll: true });
          }}
          className="fixed bottom-8 right-8 z-40 rounded-md border border-border bg-card p-3 text-foreground shadow-lg transition-colors hover:border-primary hover:text-accent"
          aria-label="Back to top"
        >
          <ArrowUp className="size-5" aria-hidden="true" />
        </m.button>
      )}
    </AnimatePresence>
  );
}
