"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, useScroll, useSpring } from "motion/react";
import * as m from "motion/react-m";
import { Menu, X } from "lucide-react";
import { site } from "@/content/site";
import { activeSection, scrollToSection, scrollToTop } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { ThemeControls } from "@/components/theme/ThemeControls";
import { HeaderSocial } from "./HeaderSocial";
import { useReducedMotionPref } from "@/components/motion/useReducedMotionPref";
import { LayoutMotion } from "@/components/motion/MotionProvider";
import { NAV_IDS, NAV_ITEMS } from "./nav";

const MENU_ID = "mobile-navigation";

/**
 * Fixed home header: logo, pill nav with scrollspy (lg+), status pill (xl+),
 * social/theme pill (md+), phone theme pair + hamburger menu (<lg). On other
 * routes the nav links point to "/#section".
 */
export function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const spring = useSpring(scrollYProgress, { stiffness: 220, damping: 40, mass: 0.4 });
  const line = useReducedMotionPref() ? scrollYProgress : spring;

  useEffect(() => {
    let queued = false;
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      if (queued || !isHome) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        setActive(activeSection(NAV_IDS));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isHome]);

  // Menu: focus first link on open; Escape / outside click / reaching lg closes.
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>("a")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Element;
      if (navRef.current?.contains(t) || t.closest?.("[data-palette-layer]")) return;
      setOpen(false);
    };
    const lg = window.matchMedia("(min-width: 1024px)");
    const onLg = () => lg.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    lg.addEventListener("change", onLg);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      lg.removeEventListener("change", onLg);
    };
  }, [open]);

  const href = (id: string) => (isHome ? `#${id}` : `/#${id}`);

  // Close the menu once keyboard focus leaves it (the palette sheet is portaled
  // outside the nav but still counts as inside), so focus never sits on page
  // content hidden under the open panel (WCAG 2.4.11).
  const onNavBlur = (e: React.FocusEvent) => {
    if (!open) return;
    const next = e.relatedTarget as Element | null;
    if (!next || navRef.current?.contains(next) || next.closest("[data-palette-layer]")) return;
    setOpen(false);
  };

  const onNav = (e: React.MouseEvent, id: string, fromMenu = false) => {
    if (!isHome) {
      setOpen(false);
      return;
    }
    e.preventDefault();
    if (fromMenu) {
      setOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
      requestAnimationFrame(() => scrollToSection(id));
    } else {
      scrollToSection(id);
    }
  };

  const status = site.availability ?? "GET IN TOUCH";

  return (
    <header>
      <LayoutMotion>
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          data-site-header=""
          onBlur={onNavBlur}
          className={cn(
            "fixed inset-x-0 top-0 z-50 transition-all duration-300",
            scrolled || open ? "bg-background/80 backdrop-blur-md" : "bg-transparent",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-x-0 bottom-0 h-px overflow-hidden transition-opacity duration-300",
              scrolled ? "opacity-100" : "opacity-0",
            )}
          >
            <m.span
              className="block h-full origin-left bg-gradient-to-r from-primary/40 via-primary to-primary/40"
              style={{ scaleX: line }}
            />
          </span>

          <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
            <Link
              href="/"
              onClick={(e) => {
                if (!isHome) return;
                e.preventDefault();
                scrollToTop();
              }}
              className="group flex shrink-0 items-center gap-2.5"
              aria-label={`${site.name}, home`}
            >
              <span
                aria-hidden="true"
                className="size-2.5 rotate-45 bg-primary transition-transform duration-300 group-hover:rotate-[135deg]"
              />
              <span className="text-lg font-extrabold tracking-tight stretch-110" aria-hidden="true">
                {site.firstName}
                <span className="text-accent"> / </span>
                {site.lastName}
              </span>
            </Link>

            <ul className="hidden items-center gap-1 rounded-full border border-border bg-card/60 px-2 py-1.5 backdrop-blur-sm lg:flex">
              {NAV_ITEMS.map((item) => {
                const on = isHome && active === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={href(item.id)}
                      onClick={(e) => onNav(e, item.id)}
                      aria-current={on ? "location" : undefined}
                      className={cn("nav-pill", on && "nav-pill-on")}
                    >
                      {on && (
                        <m.span
                          layoutId="nav-indicator"
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-primary"
                          transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.6 }}
                        />
                      )}
                      <span className="nav-pill-labels">
                        <span className="nav-pill-label">{item.label}</span>
                        <span className="nav-pill-label nav-pill-label-alt" aria-hidden="true">
                          {item.label}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-1.5">
              <a
                href={`mailto:${site.email}`}
                className="mono-label hidden items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1.5 !text-[11px] text-accent xl:inline-flex"
              >
                <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-accent" />
                {status}
              </a>

              {/* lg–xl: the pill nav leaves no room for the social icons next to the
                  theme/motion controls, so they step aside until xl (GitHub and
                  email stay in the contact section and footer). */}
              <div className="hidden items-center gap-0.5 rounded-full border border-border px-1.5 py-1 md:flex">
                <HeaderSocial itemClassName="rounded-full p-2 lg:max-xl:hidden" iconClassName="size-3.5" />
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-border lg:max-xl:hidden" />
                <ThemeControls />
              </div>

              <ThemeControls motion={false} className="max-[359px]:hidden md:hidden [&_button]:after:absolute [&_button]:after:-inset-1.5 [&_button]:after:content-['']" />

              <button
                ref={toggleRef}
                type="button"
                data-menu-toggle=""
                className="p-2.5 text-foreground lg:hidden"
                onClick={() => setOpen((o) => !o)}
                aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={open}
                aria-controls={MENU_ID}
              >
                {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
              </button>
            </div>
          </div>

          {/* No-JS fallback for the <lg menu (the toggle is hidden without JS). */}
          <noscript>
            <ul className="container-page flex flex-wrap gap-x-5 pb-2 text-sm font-medium lg:hidden">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a href={href(item.id)} className="inline-flex min-h-11 items-center text-muted-foreground hover:text-accent">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </noscript>

          <AnimatePresence initial={false}>
            {open && (
              <m.div
                ref={menuRef}
                id={MENU_ID}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden border-b border-border bg-background lg:hidden"
              >
                <div className="flex flex-col gap-1 px-5 py-4 md:px-8">
                  <ul className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => {
                      const on = isHome && active === item.id;
                      return (
                        <li key={item.id}>
                          <a
                            href={href(item.id)}
                            onClick={(e) => onNav(e, item.id, true)}
                            aria-current={on ? "location" : undefined}
                            className={cn(
                              "block py-2.5 font-medium transition-colors",
                              on ? "text-foreground" : "text-muted-foreground hover:text-accent",
                            )}
                          >
                            {item.label}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
                    {/* 36px icons with a ::after hit area expanded to 44px (R06). */}
                    <div className="flex items-center gap-2">
                      <HeaderSocial
                        itemClassName="relative rounded-md p-2.5 after:absolute after:-inset-1 after:content-['']"
                        iconClassName="size-4"
                      />
                    </div>
                    <ThemeControls
                      sheet
                      className="gap-3 [&_button]:after:absolute [&_button]:after:-inset-1.5 [&_button]:after:content-['']"
                    />
                  </div>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </nav>
      </LayoutMotion>
    </header>
  );
}
