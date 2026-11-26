# Engineering Notes: article format

Each article is `content/notes/<slug>.md`. Its title, summary, category and tags live in `content/notes.ts`, so the file starts directly with the body. Do not repeat the title as a heading. Reading time is computed from the body.

## Supported Markdown (nothing else is rendered)

- `## Heading` for sections and `### Heading` for subsections. Never `#`.
- Paragraphs separated by a blank line.
- `- item` bullet lists and `1. item` numbered lists. One level only, no nesting. One line per item.
- Fenced code blocks with a language:
  - Highlighted: `ts`, `tsx`, `js`, `jsx`, `json`.
  - Shown plain: `bash`, `kotlin`, `swift`, `groovy`, `xml`, `yaml`, `ruby`, `text`.
  - Keep lines under about 80 characters, because phones scroll code sideways.
- Inline formatting:
  - `` `code` ``, `**bold**`, `*italic*`.
  - `[text](https://…)` for external links, or `[text](/notes/<slug>)` to link another article.
- Callouts: a one-paragraph blockquote whose first word is a bold label. The label must be `Note:`, `Warning:`, `Tip:` or `Illustrative example:`.
  ```
  > **Note:** text…
  ```
- GFM tables: a header row, a `| --- |` separator row, then body rows. Cells contain no pipes.

Not supported: raw HTML, images, nested lists, footnotes, headings deeper than `###`, setext headings.

## Required structure

The headings can be specific, but every article covers these, in this order:

1. `## Introduction`: the engineering problem.
2. Technical explanation.
3. Architecture or implementation approach, with code where it helps.
4. `## Common mistakes and pitfalls`
5. A performance, security or reliability section.
6. `## Testing and debugging`
7. `## Key takeaways`: a bullet list.

Length: about 800–1,300 words of prose, not counting code.

## Truthfulness

- Do not write invented personal anecdotes, client stories, incidents, metrics, revenue or download numbers.
- Present any scenario as hypothetical, either with an `Illustrative example:` callout or in wording such as "consider an app that…".
- Code must be valid for the versions named in the article.
