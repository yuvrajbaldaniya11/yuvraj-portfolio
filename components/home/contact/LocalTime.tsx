"use client";

import { useSyncExternalStore } from "react";
import { site } from "@/content/site";

/**
 * The owner's local time (reference: its "India (IST)" clock).
 *
 * The wall clock is an external source, so it is read with
 * useSyncExternalStore rather than an effect + setState: the server snapshot is
 * null, so the first client render matches the server markup exactly, and React
 * swaps in the real time after hydration.
 */

/** Minute index, so the snapshot is stable for the whole minute React re-reads it. */
const getSnapshot = () => Math.floor(Date.now() / 60_000);

/** Nothing to render before hydration — the server has no idea of the viewer's clock. */
const getServerSnapshot = () => null;

function subscribe(onChange: () => void) {
  // Polled rather than aligned to the minute: the snapshot only changes when
  // the minute does, so extra wake-ups cost one comparison each.
  const id = setInterval(onChange, 20_000);
  return () => clearInterval(id);
}

const formatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  // Read from the IANA database, so it stays right without a hard-coded offset.
  timeZone: "Asia/Kolkata",
});

export function LocalTime({ className }: { className?: string }) {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const time = minute === null ? null : formatter.format(minute * 60_000);

  return (
    <p className={className}>
      <span
        aria-hidden="true"
        className="mr-2 inline-block size-1.5 animate-pulse rounded-full bg-primary align-middle"
      />
      {site.city}, India
      {time && (
        <>
          {" · "}
          <span className="text-foreground">{time} IST</span>
        </>
      )}
    </p>
  );
}
