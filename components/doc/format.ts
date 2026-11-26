const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2025-07" → "Jul 2025". Parsed by hand so there is no timezone shift. */
export function formatMonth(iso: string) {
  const [year, month] = iso.split("-");
  const m = Number(month);
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${year}` : year;
}

/** "Jul 2025 – Present" (en dash, reference meta style). */
export function formatRange(startISO: string, endISO: string | null, sep = " – ") {
  return `${formatMonth(startISO)}${sep}${endISO ? formatMonth(endISO) : "Present"}`;
}

const listFormat = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

/** ["a","b","c"] → "a, b, and c". */
export function joinList(items: readonly string[]) {
  return listFormat.format(items);
}
