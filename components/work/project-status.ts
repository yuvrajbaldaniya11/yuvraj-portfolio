import type { Project } from "@/content/types";

/**
 * Release state, so an unreleased build is never read as shipped.
 * "live": on a store, or live on the web (`liveUrl`). "incoming": built, not
 * released yet. "other": client and personal work that is neither.
 */
export type StatusGroup = "live" | "incoming" | "other";

export function statusGroup(p: Project): StatusGroup {
  if (p.storeStatus === "live" || p.liveUrl) return "live";
  if (p.storeStatus === "incoming") return "incoming";
  return "other";
}

/** Short label: "Live · 2025", "Live", "Incoming", the year, or null. */
export function statusLabel(p: Project): string | null {
  const group = statusGroup(p);
  if (group === "live") return p.year ? `Live · ${p.year}` : "Live";
  if (group === "incoming") return "Incoming";
  return p.year ? String(p.year) : null;
}

export const STATUS_GROUPS: { id: StatusGroup; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "incoming", label: "Incoming" },
  { id: "other", label: "Client & personal" },
];
