import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Link that opens in a new tab with rel="noopener noreferrer", a trailing ↗
 * icon (nudges on hover) and sr-only "(opens in new tab)".
 *
 * @example <ExternalLink href={site.social.github}>GitHub</ExternalLink>
 */
export function ExternalLink({
  href,
  children,
  className,
  icon = true,
  iconClassName,
  "aria-label": ariaLabel,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  icon?: boolean;
  iconClassName?: string;
  "aria-label"?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel ? `${ariaLabel} (opens in new tab)` : undefined}
      className={cn("group/ext inline-flex items-center gap-1", className)}
    >
      {children}
      {icon && (
        <ArrowUpRight
          aria-hidden="true"
          className={cn(
            "size-[1em] transition-transform group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5",
            iconClassName,
          )}
        />
      )}
      {!ariaLabel && <span className="sr-only"> (opens in new tab)</span>}
    </a>
  );
}
