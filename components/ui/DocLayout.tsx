import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Breadcrumb, type Crumb } from "./Breadcrumb";

export type DocLayoutProps = {
  breadcrumb: Crumb[];
  /** Accent mono eyebrow (write it in caps, use · separators). */
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Max width of the h1 in ch (About 16, case study 22, article 24). */
  titleMaxCh?: number;
  /** Muted lede under the title. */
  dek?: ReactNode;
  /** Replaces the lede's default width/size classes (e.g. Research-style "mt-6 max-w-[64ch] text-lg"). */
  dekClassName?: string;
  children?: ReactNode;
  className?: string;
};

/**
 * Interior "editorial document" template (reference Template A): no header or
 * footer, max-w-4xl column, breadcrumb, eyebrow, display h1, lede, then
 * <DocSection> blocks. Renders <main id="main">.
 *
 * @example
 * <DocLayout breadcrumb={[{label:"Home",href:"/"},{label:"About"}]} eyebrow="SURAT · REACT NATIVE"
 *   title={`About ${site.name}`} titleMaxCh={16} dek={site.hero.description}>
 *   <DocSection title="Experience">…</DocSection>
 * </DocLayout>
 */
export function DocLayout({
  breadcrumb,
  eyebrow,
  title,
  titleMaxCh,
  dek,
  dekClassName,
  children,
  className,
}: DocLayoutProps) {
  return (
    <main id="main" tabIndex={-1} className="min-h-screen outline-none">
      <div className={cn("mx-auto max-w-4xl px-5 pt-16 pb-24 sm:pb-16 md:px-8 md:py-24", className)}>
        <Breadcrumb items={breadcrumb} />
        {eyebrow && (
          <p className="mono-label mb-4 text-accent">
            {typeof eyebrow === "string" ? <Eyebrow text={eyebrow} /> : eyebrow}
          </p>
        )}
        <h1 className="display-lg" style={titleMaxCh ? { maxWidth: `${titleMaxCh}ch` } : undefined}>
          {title}
        </h1>
        {dek && (
          // md:leading-7: the reference's text-xl line-height (1.75rem) wins over leading-relaxed from md up.
          <p
            className={cn(
              "leading-relaxed text-muted-foreground",
              dekClassName ?? "mt-7 max-w-[65ch] text-lg md:text-xl md:leading-7",
            )}
          >
            {dek}
          </p>
        )}
        {children}
      </div>
    </main>
  );
}

/**
 * Ruled section inside <DocLayout>: hairline top rule, mt-16 pt-10, 2xl
 * extra-bold h2 (labelled by its heading).
 */
export function DocSection({
  id,
  title,
  children,
  className,
}: {
  id: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("rule-t mt-16 pt-10", className)}>
      <h2 id={`${id}-title`} className="text-2xl font-extrabold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * "A B · C D" eyebrow that wraps word by word with the "·" drawn in the gap
 * before each new segment (same technique as the home hero eyebrow). Every
 * word carries a 1ch left margin that the row's -1ch margin cancels at a line
 * start, so a separator that would start a line falls outside the
 * overflow-hidden box: no line starts or ends with "·". Screen readers get the
 * plain text.
 */
function Eyebrow({ text }: { text: string }) {
  const segments = text.split(" · ").map((seg) => seg.split(" "));
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="block overflow-hidden">
        <span className="-ml-[1ch] flex flex-wrap">
          {segments.flatMap((words, s) =>
            words.map((word, w) => (
              <span
                key={`${s}-${w}`}
                className={cn(
                  "ml-[1ch]",
                  s < segments.length - 1 && w === words.length - 1 && "mr-[2ch]",
                  s > 0 && w === 0 && "relative before:absolute before:right-[calc(100%+1ch)] before:content-['·']",
                )}
              >
                {word}
              </span>
            )),
          )}
        </span>
      </span>
    </>
  );
}
