"use client";

import { useState, type ComponentProps } from "react";
import Link from "next/link";

/**
 * <Link> that prefetches on intent (hover, focus or touch) instead of on
 * viewport entry. For links back to the home page from interior pages: a
 * viewport prefetch preloads the home route's CSS, which Chrome then reports as
 * "preloaded but not used" when the visitor stays put. Pattern from the
 * Next.js prefetching guide ("Hover-triggered prefetch").
 *
 * @example <IntentPrefetchLink href="/">Back to home</IntentPrefetchLink>
 */
export function IntentPrefetchLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [armed, setArmed] = useState(false);

  return (
    <Link
      {...props}
      prefetch={armed ? null : false}
      onMouseEnter={(e) => {
        setArmed(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setArmed(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setArmed(true);
        onTouchStart?.(e);
      }}
    />
  );
}
