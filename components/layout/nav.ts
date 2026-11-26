/**
 * Home sections linked from the header (order = scrollspy order).
 *
 * Mirrors the reference's five-item in-page nav plus Contact. Labels are kept
 * short on purpose: six pills have to fit the lg bar at exactly 1024px, where
 * the header also hides the social icons to make room.
 *
 * Every id here must be a `<section id>` on the home page — tests/helpers.ts
 * (HOME_SECTIONS) walks this list and asserts each one scrolls and takes focus.
 */
export const NAV_ITEMS = [
  { label: "Ship", id: "pipeline" },
  { label: "Work", id: "projects" },
  { label: "Apps", id: "apps" },
  { label: "Experience", id: "experience" },
  { label: "Notes", id: "notes" },
  { label: "Contact", id: "contact" },
] as const;

export const NAV_IDS = NAV_ITEMS.map((i) => i.id);
