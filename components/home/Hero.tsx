import Link from "next/link";
import { ArrowDown, ArrowRight, Download } from "lucide-react";
import { site } from "@/content/site";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/motion/Magnetic";
import { ScrambleText } from "@/components/motion/ScrambleText";
import { PillButton } from "@/components/ui/PillButton";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { HandwrittenName } from "./HandwrittenName";
import { DeviceGlyph } from "./hero/DeviceGlyph";
import { Portrait } from "./hero/Portrait";
import { HeroPanel } from "./hero/HeroPanel";
import { ScrollLink } from "./hero/ScrollLink";

// Invisible padding around small text links so the hit area reaches 44px.
const hitArea = "relative after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']";
const social = "rounded-md p-[13px] text-muted-foreground transition-colors hover:text-accent sm:p-2.5";

// Eyebrow "ROLE · PLACE" wraps word by word (each word is a flex item), and the
// "·" is drawn in the gap just left of PLACE. Every item carries a 1ch left
// margin that the row's -1ch margin cancels at a line start, so when PLACE
// wraps to a new line its "·" falls outside the overflow-hidden box: no line
// ever starts or ends with the separator.
const [eyebrowRole, ...eyebrowPlaces] = site.hero.eyebrow.split(" · ");
const eyebrowWords = eyebrowRole.split(" ");

// Tagline line box (mono). Every phrase is also laid out invisibly in the same
// grid cell, so the block is always as tall as the longest phrase at the
// current width and the rotation never shifts the content below (CLS).
const taglineText = "font-mono text-sm text-muted-foreground [text-wrap:pretty] md:text-base";

export function Hero() {
  return (
    <section id="hero" className="relative flex min-h-[92dvh] items-center pb-16 pt-28">
      <div className="grid w-full items-center gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
        <Reveal y={26} duration={0.8} fade={false} amount={0}>
          <p className="mono-label mb-6 inline-flex items-center gap-2.5 rounded-full border border-primary/50 bg-primary/10 px-5 py-2.5 text-[13px]! font-semibold text-accent md:text-sm!">
            <span aria-hidden="true" className="size-2 shrink-0 animate-pulse rounded-full bg-primary" />
            <span className="sr-only">{site.hero.eyebrow}</span>
            <span aria-hidden="true" className="min-w-0 overflow-hidden">
              <span className="-ml-[1ch] flex flex-wrap">
                {eyebrowWords.map((word, i) => (
                  <span key={i} className={i === eyebrowWords.length - 1 ? "ml-[1ch] mr-[2ch]" : "ml-[1ch]"}>
                    {word}
                  </span>
                ))}
                {eyebrowPlaces.map((place) => (
                  <span
                    key={place}
                    className="relative ml-[1ch] whitespace-nowrap before:absolute before:right-[calc(100%+1ch)] before:content-['·']"
                  >
                    {place}
                  </span>
                ))}
              </span>
            </span>
          </p>

          <div className="flex items-center gap-3 sm:gap-6">
            <HandwrittenName />
            <Magnetic strength={0.3}>
              <DeviceGlyph className="w-[76px] shrink-0 sm:w-[104px] md:w-[124px]" />
            </Magnetic>
          </div>

          <div className="mt-6 grid min-h-[2.2rem] items-start">
            {site.taglines.map((phrase) => (
              <p key={phrase} aria-hidden="true" className={`${taglineText} invisible [grid-area:1/1]`}>
                {"> "}
                {phrase}_
              </p>
            ))}
            <p className={`${taglineText} [grid-area:1/1]`}>
              <span aria-hidden="true" className="text-accent">
                {"> "}
              </span>
              <ScrambleText phrases={site.taglines} />
              <span aria-hidden="true" className="animate-caret text-accent">
                _
              </span>
            </p>
          </div>

          <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-muted-foreground md:text-lg">
            {site.hero.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-accent">
            <Link href="/about" className={`${hitArea} underline-offset-4 hover:underline`}>
              About
            </Link>
            <Link href="/experience" className={`${hitArea} underline-offset-4 hover:underline`}>
              Experience
            </Link>
          </div>

          <div className="mt-9 flex flex-wrap gap-3">
            <PillButton href="/works" rings magnetic icon={<ArrowRight aria-hidden="true" className="size-4" />}>
              View my work
            </PillButton>
            {site.resume && (
              <PillButton
                href={site.resume}
                variant="secondary"
                external
                magnetic
                icon={<Download aria-hidden="true" className="size-4" />}
              >
                Resume
              </PillButton>
            )}
          </div>

          <div className="mt-8 flex items-center gap-1">
            <a href={site.social.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in new tab)" className={social}>
              <BrandIcon name="github" className="size-[18px]" />
            </a>
            {site.social.linkedin && (
              <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in new tab)" className={social}>
                <BrandIcon name="linkedin" className="size-[18px]" />
              </a>
            )}
            <span aria-hidden="true" className="mx-2 h-5 w-px bg-border" />
            <a href={`mailto:${site.email}`} aria-label={`Email ${site.email}`} className={social}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
            </a>
          </div>
        </Reveal>

        {/* Capped and right-aligned: the portrait is square and fills this
            column, so an uncapped track (692px at 1920, 691px stacked at 768)
            would make the hero far taller than a screen. The cap is on the
            column, not the portrait, so the photo and the card below it stay
            exactly the same width at every size. */}
        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6 lg:ml-auto lg:mr-0">
          <Portrait className="mt-4 lg:mt-0" />
          <HeroPanel />
        </div>
      </div>

      <ScrollLink
        to="pipeline"
        aria-label="Scroll to How I Ship section"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-muted-foreground transition-colors hover:text-accent md:block"
      >
        <ArrowDown aria-hidden="true" className="size-5 animate-bounce" />
      </ScrollLink>
    </section>
  );
}
