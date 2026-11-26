import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const classes =
  "inline-flex min-h-11 items-center gap-2 border border-border px-5 py-3 font-semibold hover:border-primary hover:text-accent";

/**
 * Square outline CTA from the reference About page: 1px hairline, radius 0,
 * trailing ↗ icon, instant switch to the accent on hover (no transition).
 * Internal routes use next/link; http(s) links open in a new tab.
 *
 * @example <OutlineButton href="/experience">Experience</OutlineButton>
 * <OutlineButton href={site.resume} download icon={<Download className="size-4" />}>Resume</OutlineButton>
 */
export function OutlineButton({
  href,
  children,
  icon,
  download,
  className,
}: {
  href: string;
  children: ReactNode;
  /** Replaces the default ↗ icon. */
  icon?: ReactNode;
  download?: boolean | string;
  className?: string;
}) {
  const external = /^https?:\/\//.test(href);
  const isRoute = href.startsWith("/") && !/\.[a-z0-9]+$/i.test(href.split(/[?#]/)[0]);
  const content = (
    <>
      <span>{children}</span>
      {icon ?? <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />}
    </>
  );

  if (isRoute && !download) {
    return (
      <Link href={href} className={cn(classes, className)}>
        {content}
      </Link>
    );
  }

  return (
    <a
      href={href}
      download={download}
      className={cn(classes, className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {content}
      {external && <span className="sr-only"> (opens in new tab)</span>}
    </a>
  );
}

/** Wrapping row for OutlineButtons (mt-7 gap-3, like the reference). */
export function ButtonRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-7 flex flex-wrap gap-3", className)}>{children}</div>;
}
