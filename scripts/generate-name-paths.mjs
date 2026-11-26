#!/usr/bin/env node
// One-off generator for components/home/name-paths.ts.
//
// Downloads an OFL handwriting font from the google/fonts repository, lays out
// the hero name with opentype.js and exports every glyph contour as its own SVG
// path (outline data, later stroked with no fill for the "neon tube" look).
//
// Usage:
//   node scripts/generate-name-paths.mjs                 # default font (see FONTS)
//   node scripts/generate-name-paths.mjs --font nothing-you-could-do --wght 700
//   node scripts/generate-name-paths.mjs --out some/file.ts
//
// The output is committed; re-run only when the name or font changes.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

const FONTS = {
  "nothing-you-could-do": {
    family: "Nothing You Could Do",
    designer: "Kimberly Geswein",
    url: "https://github.com/google/fonts/raw/main/ofl/nothingyoucoulddo/NothingYouCouldDo.ttf",
    license: "https://github.com/google/fonts/raw/main/ofl/nothingyoucoulddo/OFL.txt",
    fontSize: 150,
  },
  caveat: {
    family: "Caveat",
    designer: "Impallari Type",
    url: "https://github.com/google/fonts/raw/main/ofl/caveat/Caveat%5Bwght%5D.ttf",
    license: "https://github.com/google/fonts/raw/main/ofl/caveat/OFL.txt",
    fontSize: 170,
    variation: { wght: 700 },
  },
};

const LINES = ["Yuvraj", "Baldaniya."];
const PAD = 6; // viewBox padding so the 5px stroke is not clipped

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontKey = arg("font", "caveat");
const outFile = path.resolve(root, arg("out", "components/home/name-paths.ts"));
const font = FONTS[fontKey];
if (!font) throw new Error(`Unknown font "${fontKey}". Use: ${Object.keys(FONTS).join(", ")}`);

async function download(url, dest) {
  if (existsSync(dest)) return readFile(dest);
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(dest, buf);
  return buf;
}

const cacheDir = path.join(tmpdir(), "yb-name-font", fontKey);
await mkdir(cacheDir, { recursive: true });
const fontBuf = await download(font.url, path.join(cacheDir, "font.ttf"));
const licenseText = (await download(font.license, path.join(cacheDir, "OFL.txt"))).toString();
const parsed = opentype.parse(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.byteLength));

const r = (n) => Math.round(n * 100) / 100;

/** Split an opentype Path into one command list per contour. */
function contours(p) {
  const out = [];
  for (const c of p.commands) {
    if (c.type === "M") out.push([]);
    out[out.length - 1]?.push(c);
  }
  return out.filter((cs) => cs.length > 2);
}

/** Approximate arc length by sampling curve segments. */
function length(cs) {
  let len = 0;
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  const seg = (fn) => {
    let px = x;
    let py = y;
    for (let i = 1; i <= 24; i++) {
      const [nx, ny] = fn(i / 24);
      len += Math.hypot(nx - px, ny - py);
      px = nx;
      py = ny;
    }
  };
  for (const c of cs) {
    if (c.type === "M") {
      x = sx = c.x;
      y = sy = c.y;
    } else if (c.type === "L") {
      len += Math.hypot(c.x - x, c.y - y);
      x = c.x;
      y = c.y;
    } else if (c.type === "Q") {
      const [x0, y0] = [x, y];
      seg((t) => [
        (1 - t) ** 2 * x0 + 2 * (1 - t) * t * c.x1 + t * t * c.x,
        (1 - t) ** 2 * y0 + 2 * (1 - t) * t * c.y1 + t * t * c.y,
      ]);
      x = c.x;
      y = c.y;
    } else if (c.type === "C") {
      const [x0, y0] = [x, y];
      seg((t) => [
        (1 - t) ** 3 * x0 + 3 * (1 - t) ** 2 * t * c.x1 + 3 * (1 - t) * t * t * c.x2 + t ** 3 * c.x,
        (1 - t) ** 3 * y0 + 3 * (1 - t) ** 2 * t * c.y1 + 3 * (1 - t) * t * t * c.y2 + t ** 3 * c.y,
      ]);
      x = c.x;
      y = c.y;
    } else if (c.type === "Z") {
      len += Math.hypot(sx - x, sy - y);
      x = sx;
      y = sy;
    }
  }
  return len;
}

function toD(cs, dx, dy) {
  return cs
    .map((c) => {
      switch (c.type) {
        case "M":
        case "L":
          return `${c.type}${r(c.x + dx)} ${r(c.y + dy)}`;
        case "Q":
          return `Q${r(c.x1 + dx)} ${r(c.y1 + dy)} ${r(c.x + dx)} ${r(c.y + dy)}`;
        case "C":
          return `C${r(c.x1 + dx)} ${r(c.y1 + dy)} ${r(c.x2 + dx)} ${r(c.y2 + dy)} ${r(c.x + dx)} ${r(c.y + dy)}`;
        default:
          return "Z";
      }
    })
    .join("");
}

const lines = LINES.map((text) => {
  const wght = arg("wght", null);
  const variation = wght ? { wght: Number(wght) } : font.variation;
  const glyphPaths = parsed.getPaths(text, 0, 0, font.fontSize, { kerning: true, variation });
  const all = glyphPaths.flatMap(contours);
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const p of glyphPaths) {
    const b = p.getBoundingBox();
    if (b.isEmpty()) continue;
    x1 = Math.min(x1, b.x1);
    y1 = Math.min(y1, b.y1);
    x2 = Math.max(x2, b.x2);
    y2 = Math.max(y2, b.y2);
  }
  const dx = PAD - x1;
  const dy = PAD - y1;
  return {
    text,
    w: Math.ceil(x2 - x1 + PAD * 2),
    h: Math.ceil(y2 - y1 + PAD * 2),
    paths: all.map((cs) => ({ d: toD(cs, dx, dy), len: r(length(cs)) })),
  };
});

const copyright = licenseText.split("\n").find((l) => l.startsWith("Copyright")) ?? "";
const ts = `// GENERATED by scripts/generate-name-paths.mjs — do not edit by hand.
// Glyph outlines of "${font.family}" by ${font.designer}, used under the SIL Open
// Font License 1.1 (see docs/fonts/${font.family.replace(/\s+/g, "")}-OFL.txt). ${copyright.trim()}
// One path per glyph contour; \`len\` is the approximate stroke length in viewBox units.

export type NamePath = { d: string; len: number };
export type NameLine = { text: string; w: number; h: number; paths: NamePath[] };

export const nameFont = ${JSON.stringify(font.family)};

export const nameLines: NameLine[] = ${JSON.stringify(lines, null, 2)};
`;

await mkdir(path.dirname(outFile), { recursive: true });
await writeFile(outFile, ts);
console.log(
  `Wrote ${path.relative(root, outFile)} (${font.family}): ` +
    lines.map((l) => `${l.text} ${l.w}x${l.h} ${l.paths.length} paths`).join(", "),
);

// Keep the font's OFL notice next to the docs (required when redistributing outlines).
const licenseOut = path.join(root, "docs", "fonts", `${font.family.replace(/\s+/g, "")}-OFL.txt`);
await mkdir(path.dirname(licenseOut), { recursive: true });
await writeFile(licenseOut, licenseText);
console.log(`Wrote ${path.relative(root, licenseOut)}`);
