import { Fragment } from "react";
import Link from "next/link";
import { IntentPrefetchLink } from "@/components/doc/IntentPrefetchLink";
import { cn } from "@/lib/utils";

const linkClass = "inline-flex items-center hover:text-accent max-md:min-h-11";

export type Crumb = { label: string; href?: string };

/**
 * Mono breadcrumb ("Home / About"). Items with `href` are links (hover accent);
 * the last item is the current page. Links to "/" prefetch on intent only, so
 * interior pages don't preload the home route's assets on load.
 *
 * @example <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "About" }]} />
 */
export function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("mono-label mb-10 text-muted-foreground", className)}>
      <ol className="flex flex-wrap items-center">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${item.label}-${i}`}>
              <li>
                {item.href && !last ? (
                  item.href === "/" ? (
                    <IntentPrefetchLink href="/" className={linkClass}>
                      {item.label}
                    </IntentPrefetchLink>
                  ) : (
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                    </Link>
                  )
                ) : (
                  <span aria-current={last ? "page" : undefined}>{item.label}</span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="whitespace-pre">
                  {" / "}
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
