#!/usr/bin/env node
// Downloads each published app's icon from its store listing into
// /public/apps/<slug>.png, so the home "App Portfolio" shelf can show the real
// icon instead of a generated monogram.
//
//   node scripts/fetch-app-icons.mjs            # every project with a store URL
//   node scripts/fetch-app-icons.mjs scaniz     # just these slugs
//   node scripts/fetch-app-icons.mjs --force    # re-download existing files
//
// Reads the store URLs straight from content/projects.ts, so it can only ever
// fetch a listing the owner has actually recorded. Prints the `icon:` lines to
// set afterwards; it never edits content files itself.
//
// Icons are saved locally on purpose: hotlinking the store CDN would make the
// page depend on an external host and leak visitors' IPs to it.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(root, "public", "apps");

// A generic client name: never identify the owner to a third-party host.
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

/** Import a dependency-free .ts module (type-only imports are erased). */
async function importTs(rel) {
  const source = readFileSync(path.join(root, rel), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: rel,
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = paint(31);
const green = paint(32);
const dim = paint(2);

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = new Set(args.filter((a) => !a.startsWith("--")));

/**
 * Pull the icon URL out of a store listing. Both stores put the app icon in
 * og:image, which avoids scraping their markup.
 */
function iconUrlFrom(html) {
  const meta =
    html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i) ??
    html.match(/<meta\s+content="([^"]+)"\s+property="og:image"/i);
  if (!meta) return null;
  let url = meta[1].replace(/&amp;/g, "&");
  // Google serves a sized variant ("...=w240-h480-rw"); ask for 512px square.
  if (/play-lh\.googleusercontent\.com/.test(url)) url = url.replace(/=[-\w]+$/, "=s512");
  // Apple serves e.g. ".../512x512bb.png" or a larger variant; 512 is plenty.
  if (/mzstatic\.com/.test(url)) url = url.replace(/\/\d+x\d+(bb)?\.(png|jpg|webp)$/i, "/512x512bb.png");
  return url;
}

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" }, redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}

const { projects } = await importTs("content/projects.ts");

const targets = projects.filter((p) => {
  if (only.size > 0 && !only.has(p.slug)) return false;
  return Boolean(p.storeUrls.playStore || p.storeUrls.appStore);
});

if (targets.length === 0) {
  console.log(
    only.size > 0
      ? `No project matched ${[...only].join(", ")} with a store URL.`
      : "No project in content/projects.ts has a store URL yet — nothing to fetch.",
  );
  process.exit(0);
}

mkdirSync(OUT_DIR, { recursive: true });

let ok = 0;
let failed = 0;
const setLines = [];

/** Extension from the served type: Google returns PNG, Apple usually JPEG. */
function extFor(contentType) {
  if (/jpe?g/.test(contentType)) return "jpg";
  if (/webp/.test(contentType)) return "webp";
  return "png";
}

for (const p of targets) {
  // An earlier run may have saved any of these.
  const existing = ["png", "jpg", "webp"]
    .map((e) => ({ e, file: path.join(OUT_DIR, `${p.slug}.${e}`) }))
    .find(({ file }) => existsSync(file));

  if (existing && !force) {
    console.log(`${dim("skip")}  ${p.slug} ${dim("(already downloaded; --force to replace)")}`);
    setLines.push([p.slug, `/apps/${p.slug}.${existing.e}`]);
    ok++;
    continue;
  }

  // Prefer Google Play: its icon is the square launcher art at a predictable size.
  const listing = p.storeUrls.playStore ?? p.storeUrls.appStore;
  try {
    const page = await get(listing);
    const url = iconUrlFrom(await page.text());
    if (!url) throw new Error("no og:image in the listing");

    const img = await get(url);
    const type = img.headers.get("content-type") ?? "";
    if (!/^image\//.test(type)) throw new Error(`icon URL returned ${type || "no content-type"}`);

    const bytes = Buffer.from(await img.arrayBuffer());
    if (bytes.length < 1024) throw new Error(`suspiciously small (${bytes.length} bytes)`);

    const ext = extFor(type);
    const dest = path.join(OUT_DIR, `${p.slug}.${ext}`);
    const rel = `/apps/${p.slug}.${ext}`;
    writeFileSync(dest, bytes);

    console.log(`${green("ok")}    ${p.slug} ${dim(`→ public/apps/${p.slug}.${ext} (${Math.round(bytes.length / 1024)} KB)`)}`);
    setLines.push([p.slug, rel]);
    ok++;
  } catch (err) {
    console.log(`${red("fail")}  ${p.slug} ${dim(`${listing} — ${err.message}`)}`);
    failed++;
  }
}

console.log(`\n${ok} downloaded, ${failed} failed.`);

if (setLines.length > 0) {
  console.log("\nSet these in content/projects.ts:\n");
  for (const [slug, rel] of setLines) console.log(`  ${slug}:  icon: "${rel}",`);
}

process.exit(failed > 0 ? 1 : 0);
