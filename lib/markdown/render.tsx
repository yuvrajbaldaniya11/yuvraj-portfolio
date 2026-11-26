import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { highlight, type LanguageName } from "sugar-high";
import { FlaskConical, Info, Lightbulb, TriangleAlert, type LucideIcon } from "lucide-react";
import { proseLink } from "@/components/doc/link-styles";
import { CopyButton } from "@/components/notes/CopyButton";
import { LANG_LABELS, inlineText, type Block, type CalloutKind, type Inline } from "./parse";

// Server-only renderer for parsed note bodies (lib/markdown/parse.ts). Output
// is React elements; the only HTML string is sugar-high's highlighted code,
// which escapes the source itself. Styles: components/notes/article.css (art-*).

const SUGAR_LANG: Record<string, LanguageName> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
  json: "json",
};

const CALLOUTS: Record<CalloutKind, { label: string; icon: LucideIcon }> = {
  note: { label: "Note", icon: Info },
  tip: { label: "Tip", icon: Lightbulb },
  warning: { label: "Warning", icon: TriangleAlert },
  example: { label: "Illustrative example", icon: FlaskConical },
};

export function MarkdownBody({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>{renderBlock(b)}</Fragment>
      ))}
    </>
  );
}

function renderBlock(b: Block): ReactNode {
  switch (b.type) {
    case "heading": {
      const Tag = b.level === 2 ? "h2" : "h3";
      return (
        <Tag id={b.id} className={`art-h${b.level}`}>
          {renderInline(b.children)}
        </Tag>
      );
    }
    case "paragraph":
      return <p>{renderInline(b.children)}</p>;
    case "list": {
      const items = b.items.map((it, i) => <li key={i}>{renderInline(it)}</li>);
      return b.ordered ? (
        <ol start={b.start !== 1 ? b.start : undefined}>{items}</ol>
      ) : (
        <ul>{items}</ul>
      );
    }
    case "code":
      return <CodeBlock lang={b.lang} code={b.code} />;
    case "callout":
      return <Callout kind={b.kind ?? "note"} label={b.label}>{renderInline(b.children)}</Callout>;
    case "table": {
      const name = b.head.map((c) => inlineText(c)).filter(Boolean).join(", ");
      return (
        <div className="art-table" role="region" aria-label={`Table: ${name}`} tabIndex={0}>
          <table>
            <thead>
              <tr>
                {b.head.map((cell, c) => (
                  <th key={c} scope="col" style={b.align[c] ? { textAlign: b.align[c]! } : undefined}>
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) =>
                    c === 0 ? (
                      <th key={c} scope="row" style={b.align[c] ? { textAlign: b.align[c]! } : undefined}>
                        {renderInline(cell)}
                      </th>
                    ) : (
                      <td key={c} style={b.align[c] ? { textAlign: b.align[c]! } : undefined}>
                        {renderInline(cell)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

function renderInline(nodes: Inline[]): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return <Fragment key={i}>{n.value}</Fragment>;
      case "code":
        return (
          <code key={i} className="art-icode">
            {n.value}
          </code>
        );
      case "strong":
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case "em":
        return <em key={i}>{renderInline(n.children)}</em>;
      case "link":
        if (n.href.startsWith("/")) {
          return (
            <Link key={i} href={n.href} className={proseLink}>
              {renderInline(n.children)}
            </Link>
          );
        }
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer" className={proseLink}>
            {renderInline(n.children)}
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        );
    }
  });
}

function Callout({ kind, label, children }: { kind: CalloutKind; label: string | null; children: ReactNode }) {
  const { icon: Icon, label: fallback } = CALLOUTS[kind];
  return (
    <div className="art-callout" data-kind={kind} role="note">
      <p className="art-callout-label mono-label">
        <Icon aria-hidden="true" className="size-4 shrink-0" />
        {label ?? fallback}
      </p>
      <p className="art-callout-body">{children}</p>
    </div>
  );
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const label = LANG_LABELS[lang] ?? lang;
  const sugar = SUGAR_LANG[lang];
  return (
    <figure className="art-code" data-lang={lang}>
      <figcaption className="art-code-bar">
        <span className="mono-label" aria-hidden="true">
          {label}
        </span>
        <CopyButton code={code} label={label} />
      </figcaption>
      {/* Focusable so keyboard users can scroll long lines (WCAG 2.1.1). */}
      <pre tabIndex={0} aria-label={`${label} code`} className="art-pre">
        {sugar ? (
          <code dangerouslySetInnerHTML={{ __html: highlight(code, { lang: sugar }) }} />
        ) : (
          <code>{code}</code>
        )}
      </pre>
    </figure>
  );
}
