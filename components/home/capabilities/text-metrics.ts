// Archivo 400 advance widths for ASCII 32–126, in 1/100 em (measured in Chrome
// from the site's next/font Archivo at font-size 100px; kerning ignored). Lets
// the server-rendered mind map wrap SVG text without measuring the DOM.
const ADV = [
  21, 27, 37, 58, 51, 95, 69, 21, 36, 36, 41, 62, 28, 33, 28, 29, 57, 52, 57, 57, 56, 57, 57, 55, 57, 57, 30, 30, 62, 62,
  62, 58, 100, 68, 70, 73, 73, 68, 61, 80, 74, 27, 56, 66, 54, 85, 74, 79, 66, 79, 73, 67, 61, 73, 65, 92, 68, 66, 64, 30,
  29, 30, 62, 48, 19, 54, 57, 52, 57, 55, 28, 56, 56, 23, 22, 51, 23, 86, 56, 57, 57, 57, 33, 51, 30, 56, 50, 72, 51, 50,
  50, 35, 25, 35, 62,
];
/** Unknown glyphs (non-ASCII) count as a wide character, so estimates err long. */
const FALLBACK = 70;

/** Estimated rendered width of `s` in Archivo 400 at `size` (same unit as size). */
export function textWidth(s: string, size: number) {
  let w = 0;
  for (const ch of s) w += ADV[(ch.codePointAt(0) ?? 0) - 32] ?? FALLBACK;
  return (w * size) / 100;
}

function greedy(words: string[], max: number, size: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size) > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Word-wraps `s` to lines no wider than `max`, using the fewest lines and then
 * the narrowest measure that keeps that count, so lines come out balanced
 * instead of one long line and a short widow.
 */
export function wrapText(s: string, max: number, size: number) {
  const words = s.split(/\s+/).filter(Boolean);
  const count = greedy(words, max, size).length;
  let lo = 0;
  let hi = max;
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2;
    if (greedy(words, mid, size).length <= count) hi = mid;
    else lo = mid;
  }
  return greedy(words, hi, size);
}
