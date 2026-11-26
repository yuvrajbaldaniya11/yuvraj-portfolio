import Link from "next/link";
import { cacheLife } from "next/cache";
import { site } from "@/content/site";

const FOOTER_LINKS = [
  { label: "About", href: "/about" },
  { label: "Works", href: "/works" },
  { label: "Notes", href: "/notes" },
  { label: "Experience", href: "/#experience" },
  { label: "Contact", href: "/#contact" },
  { label: "Privacy", href: "/privacy" },
] as const;

/** Year captured into the static shell and refreshed daily (Cache Components). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

/** Phone touch targets (R06): links grow to 44px tall below md. */
const linkClass = "inline-flex items-center hover:text-accent max-md:min-h-11";

/**
 * Single mono row footer (reference): credit, page links, email, copyright.
 * Below xl the bottom padding keeps the last row clear of the fixed
 * Back-to-top button at max scroll.
 */
export function Footer() {
  return (
    <footer className="rule-t pt-8 pb-24 xl:pb-8">
      <div className="container-page mono-label flex flex-wrap justify-between gap-3 text-muted-foreground">
        <span>
          Designed &amp; Built by {site.name}
          <span className="hidden sm:inline"> · Next.js, Tailwind CSS and Motion</span>
        </span>
        <nav aria-label="Additional pages">
          <ul className="flex flex-wrap gap-4">
            {FOOTER_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={linkClass}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <a href={`mailto:${site.email}`} className={linkClass}>
            {site.email}
          </a>
          <span>
            © <CopyrightYear /> · All rights reserved
          </span>
        </span>
      </div>
    </footer>
  );
}
