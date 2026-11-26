#!/usr/bin/env node
// Validates every Engineering Note listed in content/notes.ts against the
// format in content/notes/README.md. Usage: npm run check:notes
//
// Fails (exit 1) when an article file is missing, uses unsupported Markdown,
// lacks a required section, has under 700 words of prose, or links to an
// unknown /notes/<slug>. Warns on code lines over 90 characters.
//
// The parser is lib/markdown/parse.ts, the same module the site renders with,
// transpiled on the fly with the project's TypeScript compiler.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIN_WORDS = 700;
const MAX_CODE_LINE = 90;
const REQUIRED = ["Introduction", "Common mistakes and pitfalls", "Testing and debugging", "Key takeaways"];

/** Import a dependency-free .ts module (type-only imports are erased). */
async function importTs(rel) {
  const source = readFileSync(path.join(root, rel), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: rel,
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { notes } = await importTs("content/notes.ts");
const md = await importTs("lib/markdown/parse.ts");
const slugs = new Set(notes.map((n) => n.slug));

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = paint(31);
const yellow = paint(33);
const green = paint(32);
const dim = paint(2);

let errorCount = 0;
let warnCount = 0;
const rows = [];
const report = [];

/** Walk inline nodes and collect link hrefs. */
function collectLinks(nodes, out) {
  for (const n of nodes) {
    if (n.type === "link") out.push(n.href);
    if ("children" in n) collectLinks(n.children, out);
  }
  return out;
}

function blockInlines(b) {
  switch (b.type) {
    case "heading":
    case "paragraph":
    case "callout":
      return [b.children];
    case "list":
      return b.items;
    case "table":
      return [...b.head, ...b.rows.flat()];
    default:
      return [];
  }
}

for (const note of notes) {
  const rel = `content/notes/${note.slug}.md`;
  const errors = [];
  const warnings = [];

  if (!existsSync(path.join(root, rel))) {
    errors.push("file is missing");
    rows.push({ slug: note.slug, words: "-", code: "-", time: "-", status: "missing" });
    report.push({ rel, errors, warnings });
    errorCount += errors.length;
    continue;
  }

  const source = readFileSync(path.join(root, rel), "utf8");
  const { blocks, issues } = md.parseMarkdown(source);
  for (const issue of issues) errors.push(`line ${issue.line}: ${issue.message}`);

  // Required sections (exact h2 text), in README order.
  const h2 = blocks.filter((b) => b.type === "heading" && b.level === 2);
  const h2Text = h2.map((b) => b.text.trim().toLowerCase());
  let lastIndex = -1;
  for (const name of REQUIRED) {
    const at = h2Text.indexOf(name.toLowerCase());
    if (at === -1) errors.push(`missing required section "## ${name}"`);
    else {
      if (at < lastIndex) warnings.push(`"## ${name}" is out of the README order`);
      lastIndex = Math.max(lastIndex, at);
    }
  }
  const takeaways = blocks.findIndex(
    (b) => b.type === "heading" && b.level === 2 && b.text.trim().toLowerCase() === "key takeaways",
  );
  if (takeaways !== -1) {
    let hasList = false;
    for (let i = takeaways + 1; i < blocks.length && !(blocks[i].type === "heading" && blocks[i].level === 2); i++) {
      if (blocks[i].type === "list" && !blocks[i].ordered) hasList = true;
    }
    if (!hasList) errors.push(`"## Key takeaways" has no bullet list`);
  }
  if (h2.length && h2Text[0] !== "introduction") warnings.push(`first section is "## ${h2[0].text}", not "## Introduction"`);

  // Internal links must point at a known article.
  for (const b of blocks) {
    for (const nodes of blockInlines(b)) {
      for (const href of collectLinks(nodes, [])) {
        const m = /^\/notes\/([a-z0-9-]+)/.exec(href);
        if (m && !slugs.has(m[1])) errors.push(`link to unknown article "${href}"`);
        if (m && m[1] === note.slug) warnings.push(`links to itself ("${href}")`);
        if (href.startsWith("http://")) warnings.push(`insecure link "${href}"`);
      }
    }
  }

  // Code: long lines, and one code block per fence language check is in the parser.
  for (const b of blocks) {
    if (b.type !== "code") continue;
    b.code.split("\n").forEach((line, i) => {
      if (line.length > MAX_CODE_LINE) {
        warnings.push(`line ${b.line + 1 + i}: code line is ${line.length} chars (over ${MAX_CODE_LINE})`);
      }
    });
  }

  const stats = md.readingStats(blocks);
  if (stats.proseWords < MIN_WORDS) errors.push(`only ${stats.proseWords} words of prose (minimum ${MIN_WORDS})`);
  if (source.trimStart().startsWith("# ")) errors.push("starts with a title heading (the title comes from content/notes.ts)");

  rows.push({
    slug: note.slug,
    words: stats.proseWords,
    code: stats.codeBlocks,
    time: `${stats.minutes} min`,
    status: errors.length ? "FAIL" : warnings.length ? "warn" : "ok",
  });
  report.push({ rel, errors, warnings });
  errorCount += errors.length;
  warnCount += warnings.length;
}

// Files in content/notes that no entry points at.
const orphans = (await import("node:fs"))
  .readdirSync(path.join(root, "content/notes"))
  .filter((f) => f.endsWith(".md") && f !== "README.md" && !slugs.has(f.replace(/\.md$/, "")));

const missing = rows.filter((r) => r.status === "missing").map((r) => r.slug);
for (const { rel, errors, warnings } of report) {
  if (!errors.length && !warnings.length) continue;
  if (errors.length === 1 && errors[0] === "file is missing") continue;
  console.log(`\n${rel}`);
  for (const e of errors) console.log(`  ${red("error")} ${e}`);
  for (const w of warnings) console.log(`  ${yellow("warn ")} ${w}`);
}
if (missing.length) {
  console.log(`\n${red("error")} ${missing.length} article file${missing.length === 1 ? " is" : "s are"} missing:`);
  for (const slug of missing) console.log(`  content/notes/${slug}.md`);
}
if (orphans.length) {
  console.log("");
  for (const f of orphans) console.log(`${yellow("warn ")} content/notes/${f} is not listed in content/notes.ts`);
  warnCount += orphans.length;
}

// Per-article table.
const head = { slug: "Article", words: "Words", code: "Code blocks", time: "Reading", status: "Status" };
const cols = Object.keys(head);
const width = Object.fromEntries(cols.map((c) => [c, Math.max(...[head, ...rows].map((r) => String(r[c]).length))]));
const fmt = (r, color = (s) => s) =>
  cols
    .map((c) => {
      const v = String(r[c]);
      const cell = c === "words" || c === "code" ? v.padStart(width[c]) : v.padEnd(width[c]);
      return c === "status" ? color(cell) : cell;
    })
    .join("  ");
console.log(`\n${dim(fmt(head))}`);
for (const r of rows) {
  const color = r.status === "ok" ? green : r.status === "warn" ? yellow : red;
  console.log(fmt(r, color));
}

const ok = rows.filter((r) => r.status === "ok" || r.status === "warn").length;
console.log(
  `\n${ok}/${notes.length} articles pass · ${errorCount} error${errorCount === 1 ? "" : "s"} · ${warnCount} warning${warnCount === 1 ? "" : "s"}`,
);
process.exit(errorCount ? 1 : 0);
