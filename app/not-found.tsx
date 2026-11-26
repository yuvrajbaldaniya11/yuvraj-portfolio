import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { site } from "@/content/site";
import { IntentPrefetchLink } from "@/components/doc/IntentPrefetchLink";

export const metadata: Metadata = {
  title: { absolute: `Page Not Found | ${site.name}` },
  description: "That page is unavailable.",
  // Next.js adds <meta name="robots" content="noindex"> to not-found responses itself.
  alternates: { canonical: null },
};

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Selected Work", href: "/works" },
  { label: "About", href: "/about" },
] as const;

/** Reference 404: centered card, red alert icon, three accent links. Uses the site border token. */
export default function NotFound() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex min-h-screen w-full items-center justify-center bg-background outline-none"
    >
      <div className="mx-4 w-full max-w-md rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="p-6">
          <div className="mb-4 flex gap-2">
            <CircleAlert aria-hidden="true" className="size-8 shrink-0 text-red-500" />
            <h1 className="text-2xl font-bold text-foreground">404 Page Not Found</h1>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            That page is unavailable. You can continue with the portfolio or browse the projects.
          </p>
          <nav aria-label="Useful pages" className="mt-6 flex flex-wrap gap-x-5 text-sm font-semibold text-accent">
            {LINKS.map((l) => {
              // Home prefetches on intent only, so its CSS isn't preloaded unused on every 404.
              const L = l.href === "/" ? IntentPrefetchLink : Link;
              return (
                <L key={l.href} href={l.href} className="-my-3 inline-flex min-h-11 items-center hover:underline">
                  {l.label}
                </L>
              );
            })}
          </nav>
        </div>
      </div>
    </main>
  );
}
