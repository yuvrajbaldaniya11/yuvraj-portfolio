// Parser for the restricted Markdown subset in content/notes/README.md.
//
// Pure and dependency-free on purpose: the site renders its output
// (lib/markdown/render.tsx) and scripts/check-notes.mjs transpiles and runs
// this same file, so "what the validator accepts" and "what the page renders"
// can never drift apart. Anything outside the subset is reported as an issue
// (the validator fails on issues); the renderer still shows it as plain text.

export type Inline =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type CalloutKind = "note" | "warning" | "tip" | "example";

export type Block =
  | { type: "heading"; level: 2 | 3; id: string; text: string; children: Inline[]; line: number }
  | { type: "paragraph"; children: Inline[] }
  | { type: "list"; ordered: boolean; start: number; items: Inline[][] }
  | { type: "code"; lang: string; code: string; line: number }
  | { type: "callout"; kind: CalloutKind | null; label: string | null; children: Inline[] }
  | { type: "table"; head: Inline[][]; align: TableAlign[]; rows: Inline[][][] };

export type TableAlign = "left" | "center" | "right" | null;

export type Issue = { line: number; message: string };

export type ParsedMarkdown = { blocks: Block[]; issues: Issue[] };

/** Fence languages that get syntax highlighting. */
export const HIGHLIGHTED_LANGS = ["ts", "tsx", "js", "jsx", "json"] as const;
/** Fence languages that render as plain monospaced text. */
export const PLAIN_LANGS = ["bash", "kotlin", "swift", "groovy", "xml", "yaml", "ruby", "text"] as const;
export const CODE_LANGS: readonly string[] = [...HIGHLIGHTED_LANGS, ...PLAIN_LANGS];

export const LANG_LABELS: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TSX",
  js: "JavaScript",
  jsx: "JSX",
  json: "JSON",
  bash: "Bash",
  kotlin: "Kotlin",
  swift: "Swift",
  groovy: "Groovy",
  xml: "XML",
  yaml: "YAML",
  ruby: "Ruby",
  text: "Text",
};

export const CALLOUT_LABELS: Record<string, CalloutKind> = {
  "Note:": "note",
  "Warning:": "warning",
  "Tip:": "tip",
  "Illustrative example:": "example",
};

/** Ids the article page already uses; a heading with the same slug gets a suffix. */
const RESERVED_IDS = new Set(["main", "toc", "article", "related", "content"]);

const FENCE = /^(\s*)(`{3,}|~{3,})\s*([^\s`]*)\s*$/;
const HEADING = /^(#{1,6})(?:\s+(.*?))?\s*#*\s*$/;
const BULLET = /^(\s*)([-*+])\s+(.*)$/;
const ORDERED = /^(\s*)(\d{1,9})[.)]\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const HTML_TAG = /<\/?[A-Za-z][\w-]*(\s[^<>]*)?\/?>|<!--/;

/** "Common mistakes & pitfalls" → "common-mistakes-pitfalls" */
export function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/[\s-]+/g, "-") || "section"
  );
}

/** Plain text of inline nodes (for ids, labels and word counts). */
export function inlineText(nodes: Inline[]): string {
  return nodes.map((n) => (n.type === "text" || n.type === "code" ? n.value : inlineText(n.children))).join("");
}

export function parseMarkdown(source: string): ParsedMarkdown {
  const lines = source.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  const blocks: Block[] = [];
  const issues: Issue[] = [];
  const usedIds = new Map<string, number>();
  const issue = (line: number, message: string) => issues.push({ line, message });

  let para: { text: string[]; line: number } | null = null;
  const flushPara = () => {
    if (!para) return;
    blocks.push({ type: "paragraph", children: parseInline(para.text.join(" "), para.line, issue) });
    para = null;
  };

  const uniqueId = (text: string) => {
    const base = slugify(text);
    const seen = usedIds.get(base) ?? (RESERVED_IDS.has(base) ? 1 : 0);
    usedIds.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const lineNo = i + 1;

    // Blank line ends a paragraph.
    if (raw.trim() === "") {
      flushPara();
      i++;
      continue;
    }

    // Fenced code block.
    const fence = FENCE.exec(raw);
    if (fence) {
      flushPara();
      const [, indent, marker, lang] = fence;
      if (indent.length > 0) issue(lineNo, "Indented code fence (code blocks cannot be nested in lists or quotes)");
      if (marker[0] === "~") issue(lineNo, "Use ``` for code fences, not ~~~");
      if (!lang) issue(lineNo, "Code fence has no language");
      else if (!CODE_LANGS.includes(lang)) issue(lineNo, `Unknown code language "${lang}"`);
      const body: string[] = [];
      let j = i + 1;
      let closed = false;
      while (j < lines.length) {
        const close = lines[j].trim();
        if (close.startsWith(marker[0].repeat(marker.length)) && /^(`{3,}|~{3,})$/.test(close)) {
          closed = true;
          break;
        }
        body.push(lines[j]);
        j++;
      }
      if (!closed) issue(lineNo, "Unclosed code fence");
      blocks.push({ type: "code", lang: lang || "text", code: dedent(body).join("\n"), line: lineNo });
      i = closed ? j + 1 : j;
      continue;
    }

    // ATX heading.
    const heading = HEADING.exec(raw);
    if (heading && raw.trimStart().startsWith("#")) {
      flushPara();
      const hashes = heading[1].length;
      const text = (heading[2] ?? "").trim();
      if (hashes === 1) issue(lineNo, "`#` (h1) headings are not allowed: the page title is the h1");
      if (hashes > 3) issue(lineNo, `Headings deeper than ### are not supported (found ${"#".repeat(hashes)})`);
      if (!text) issue(lineNo, "Empty heading");
      const children = parseInline(text, lineNo, issue);
      const plain = inlineText(children);
      blocks.push({
        type: "heading",
        level: hashes <= 2 ? 2 : 3,
        id: uniqueId(plain),
        text: plain,
        children,
        line: lineNo,
      });
      i++;
      continue;
    }

    // Setext underline or thematic break.
    if (/^\s{0,3}(=+|-+)\s*$/.test(raw) && para) {
      issue(lineNo, "Setext headings (text underlined with === or ---) are not supported");
      flushPara();
      i++;
      continue;
    }
    if (HR.test(raw)) {
      flushPara();
      issue(lineNo, "Horizontal rules are not supported");
      i++;
      continue;
    }

    // Blockquote → callout.
    if (QUOTE.test(raw)) {
      flushPara();
      const parts: string[] = [];
      let j = i;
      let multiPara = false;
      while (j < lines.length && QUOTE.test(lines[j])) {
        const inner = QUOTE.exec(lines[j])![1];
        if (inner.trim() === "") multiPara = parts.length > 0;
        else {
          if (/^\s*([-*+]|\d+[.)])\s|^\s*#|^\s*>|^\s*```/.test(inner)) {
            issue(j + 1, "Callouts hold one plain paragraph (no lists, headings, code or nested quotes)");
          }
          parts.push(inner.trim());
        }
        j++;
      }
      if (multiPara) issue(lineNo, "Callouts hold a single paragraph");
      const text = parts.join(" ");
      const label = /^\*\*([^*]+?:)\*\*\s*/.exec(text);
      const kind = label ? CALLOUT_LABELS[label[1]] : undefined;
      if (!label) {
        issue(lineNo, "Blockquotes must start with a bold callout label (**Note:**, **Warning:**, **Tip:**, **Illustrative example:**)");
      } else if (!kind) {
        issue(lineNo, `Unknown callout label "${label[1]}"`);
      }
      const bodyText = label ? text.slice(label[0].length) : text;
      blocks.push({
        type: "callout",
        kind: kind ?? null,
        label: label ? label[1].replace(/:$/, "") : null,
        children: parseInline(bodyText, lineNo, issue),
      });
      i = j;
      continue;
    }

    // Lists (one level, one line per item).
    const bullet = BULLET.exec(raw);
    const ordered = ORDERED.exec(raw);
    if (bullet || ordered) {
      flushPara();
      const isOrdered = !bullet;
      const items: Inline[][] = [];
      const itemText: { text: string; line: number }[] = [];
      const start = ordered ? Number(ordered[2]) : 1;
      let j = i;
      while (j < lines.length) {
        const l = lines[j];
        if (l.trim() === "") {
          // A blank line between items of the same list keeps the list going (loose list).
          const next = lines[j + 1];
          if (next !== undefined && (isOrdered ? ORDERED.test(next) : BULLET.test(next)) && !/^\s/.test(next)) {
            j++;
            continue;
          }
          break;
        }
        const b = BULLET.exec(l);
        const o = ORDERED.exec(l);
        const m = isOrdered ? o : b;
        if (m) {
          if (m[1].length > 0) issue(j + 1, "Nested or indented list items are not supported");
          if (!isOrdered && m[2] !== "-") issue(j + 1, `Use "- " for bullets, not "${m[2]} "`);
          itemText.push({ text: m[3], line: j + 1 });
          j++;
          continue;
        }
        if (isOrdered ? b : o) {
          issue(j + 1, "Mixed bullet and numbered items in one list");
          itemText.push({ text: (b ?? o)![3], line: j + 1 });
          j++;
          continue;
        }
        if (FENCE.test(l) || /^\s*#/.test(l) || QUOTE.test(l) || l.trimStart().startsWith("|")) break;
        // Continuation text: README asks for one line per item.
        issue(j + 1, "List items must fit on one line (continuation lines are not supported)");
        if (itemText.length) itemText[itemText.length - 1].text += ` ${l.trim()}`;
        j++;
      }
      for (const it of itemText) items.push(parseInline(it.text, it.line, issue));
      blocks.push({ type: "list", ordered: isOrdered, start, items });
      i = j;
      continue;
    }

    // GFM table: header row + separator row.
    if (raw.trimStart().startsWith("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      flushPara();
      const head = splitRow(raw);
      const align = splitRow(lines[i + 1]).map<TableAlign>((c) => {
        const l = c.startsWith(":");
        const r = c.endsWith(":");
        return l && r ? "center" : r ? "right" : l ? "left" : null;
      });
      if (align.length !== head.length) issue(i + 2, "Table separator row has a different number of cells than the header");
      const rows: Inline[][][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trimStart().startsWith("|")) {
        const cells = splitRow(lines[j]);
        if (cells.length !== head.length) {
          issue(j + 1, `Table row has ${cells.length} cells, the header has ${head.length} (cells cannot contain pipes)`);
        }
        const fitted = head.map((_, c) => cells[c] ?? "");
        rows.push(fitted.map((c) => parseInline(c, j + 1, issue)));
        j++;
      }
      blocks.push({ type: "table", head: head.map((c) => parseInline(c, i + 1, issue)), align, rows });
      i = j;
      continue;
    }
    if (raw.trimStart().startsWith("|") && !para) {
      issue(lineNo, "Table without a | --- | separator row");
    }

    // Paragraph text.
    if (/^ {4,}\S/.test(raw) && !para) issue(lineNo, "Indented code blocks are not supported (use a fenced block)");
    if (/^\s*<[A-Za-z!/]/.test(raw)) issue(lineNo, "Raw HTML is not supported");
    if (para) para.text.push(raw.trim());
    else para = { text: [raw.trim()], line: lineNo };
    i++;
  }
  flushPara();

  return { blocks, issues };
}

/** Remove the common leading indentation of a code block (keeps relative indents). */
function dedent(body: string[]) {
  const indents = body.filter((l) => l.trim()).map((l) => /^ */.exec(l)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return min ? body.map((l) => l.slice(min)) : body;
}

function splitRow(row: string) {
  let s = row.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cell = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (s[i] === "|") {
      cells.push(cell.trim());
      cell = "";
    } else cell += s[i];
  }
  cells.push(cell.trim());
  return cells;
}

const LINK_TARGET = /^(https?:\/\/\S+|\/notes(\/[a-z0-9-]+)?\/?(#[\w-]+)?)$/;

/**
 * Inline parser: `code`, **bold**, *italic*, [text](href), backslash escapes.
 * Unsupported inline syntax (HTML, images, other link targets) is reported.
 */
export function parseInline(src: string, line: number, report: (line: number, message: string) => void): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const pushText = () => {
    if (!text) return;
    if (HTML_TAG.test(text)) report(line, `Raw HTML is not supported: "${HTML_TAG.exec(text)![0]}"`);
    const last = out[out.length - 1];
    if (last && last.type === "text") last.value += text;
    else out.push({ type: "text", value: text });
    text = "";
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    if (ch === "\\" && i + 1 < src.length && /[\\`*_{}[\]()#+\-.!|<>~]/.test(src[i + 1])) {
      text += src[i + 1];
      i += 2;
      continue;
    }

    if (ch === "`") {
      const run = /^`+/.exec(src.slice(i))![0];
      const close = findBacktickClose(src, i + run.length, run.length);
      if (close === -1) {
        text += run;
        i += run.length;
        continue;
      }
      pushText();
      let code = src.slice(i + run.length, close);
      if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ")) code = code.slice(1, -1);
      out.push({ type: "code", value: code });
      i = close + run.length;
      continue;
    }

    if (ch === "!" && src[i + 1] === "[") {
      const link = matchLink(src, i + 1);
      if (link) {
        report(line, "Images are not supported");
        text += link.label;
        i = link.end;
        continue;
      }
    }

    if (ch === "[") {
      const link = matchLink(src, i);
      if (link) {
        pushText();
        if (!LINK_TARGET.test(link.href)) {
          report(line, `Unsupported link target "${link.href}" (use https://… or /notes/<slug>)`);
        }
        out.push({ type: "link", href: link.href, children: parseInline(link.label, line, report) });
        i = link.end;
        continue;
      }
    }

    if (ch === "*" && src[i + 1] === "*") {
      const close = findDelim(src, i + 2, "**");
      if (close > i + 2) {
        pushText();
        out.push({ type: "strong", children: parseInline(src.slice(i + 2, close), line, report) });
        i = close + 2;
        continue;
      }
    }

    if (ch === "*" && src[i + 1] !== "*" && src[i + 1] !== " " && src[i + 1] !== undefined) {
      const close = findDelim(src, i + 1, "*");
      if (close > i + 1 && src[close - 1] !== " ") {
        pushText();
        out.push({ type: "em", children: parseInline(src.slice(i + 1, close), line, report) });
        i = close + 1;
        continue;
      }
    }

    text += ch;
    i++;
  }
  pushText();
  return out;
}

function findBacktickClose(src: string, from: number, len: number) {
  let i = from;
  while (i < src.length) {
    const at = src.indexOf("`", i);
    if (at === -1) return -1;
    const run = /^`+/.exec(src.slice(at))![0];
    if (run.length === len) return at;
    i = at + run.length;
  }
  return -1;
}

/** Closing delimiter outside code spans and links; for "*" skip "**" pairs. */
function findDelim(src: string, from: number, delim: "*" | "**") {
  let i = from;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === "`") {
      const run = /^`+/.exec(src.slice(i))![0];
      const close = findBacktickClose(src, i + run.length, run.length);
      i = close === -1 ? i + run.length : close + run.length;
      continue;
    }
    if (delim === "**" && src.startsWith("**", i)) return i;
    if (delim === "*" && ch === "*") {
      if (src[i + 1] === "*") {
        // Skip a nested **bold** span inside the italic text.
        const close = findDelim(src, i + 2, "**");
        if (close === -1) return -1;
        i = close + 2;
        continue;
      }
      return i;
    }
    i++;
  }
  return -1;
}

function matchLink(src: string, open: number) {
  let depth = 0;
  let i = open;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === "`") {
      const run = /^`+/.exec(src.slice(i))![0];
      const close = findBacktickClose(src, i + run.length, run.length);
      if (close !== -1) i = close + run.length - 1;
      continue;
    }
    if (ch === "[") depth++;
    else if (ch === "]" && --depth === 0) break;
  }
  if (depth !== 0 || src[i + 1] !== "(") return null;
  const close = src.indexOf(")", i + 2);
  if (close === -1) return null;
  const href = src.slice(i + 2, close).trim();
  if (!href || /\s/.test(href)) return null;
  return { label: src.slice(open + 1, i), href, end: close + 1 };
}

export type ReadingStats = {
  /** Words outside code blocks and headings (paragraphs, lists, callouts, tables). */
  proseWords: number;
  /** Whitespace-separated tokens inside code blocks. */
  codeWords: number;
  codeBlocks: number;
  /** Rounded minutes, at least 1. */
  minutes: number;
};

/** Prose is read at about 220 wpm; code is read about half as fast. */
export const PROSE_WPM = 220;
export const CODE_WPM = 110;

const countWords = (s: string) => (s.match(/[A-Za-z0-9À-ɏ]+(?:['’.-][A-Za-z0-9]+)*/g) ?? []).length;

export function readingStats(blocks: Block[]): ReadingStats {
  let proseWords = 0;
  let headingWords = 0;
  let codeWords = 0;
  let codeBlocks = 0;
  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        headingWords += countWords(b.text);
        break;
      case "paragraph":
      case "callout":
        proseWords += countWords(inlineText(b.children)) + (b.type === "callout" && b.label ? countWords(b.label) : 0);
        break;
      case "list":
        for (const it of b.items) proseWords += countWords(inlineText(it));
        break;
      case "table":
        for (const row of [b.head, ...b.rows]) for (const cell of row) proseWords += countWords(inlineText(cell));
        break;
      case "code":
        codeBlocks++;
        codeWords += (b.code.match(/\S+/g) ?? []).length;
        break;
    }
  }
  const minutes = Math.max(1, Math.round((proseWords + headingWords) / PROSE_WPM + codeWords / CODE_WPM));
  return { proseWords, codeWords, codeBlocks, minutes };
}

/** "7 min read" (null when unknown). */
export function formatReadingTime(minutes: number | null | undefined) {
  return minutes ? `${minutes} min read` : null;
}

/** h2 headings, in order, for the table of contents. */
export function outline(blocks: Block[]) {
  return blocks.flatMap((b) => (b.type === "heading" && b.level === 2 ? [{ id: b.id, text: b.text }] : []));
}
