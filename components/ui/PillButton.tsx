import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Magnetic } from "@/components/motion/Magnetic";
import { PingRings } from "@/components/motion/PingRings";

type Variant = "primary" | "secondary" | "accent" | "ghost";
type Size = "md" | "sm";

const base =
  "btn-push relative inline-flex items-center justify-center gap-2 rounded-full font-semibold text-sm transition-[color,background-color,border-color,opacity]";

const variants: Record<Variant, string> = {
  /** Filled accent (reference "View my work"). */
  primary: "bg-primary text-primary-foreground hover:opacity-90",
  /** Neutral outline (reference "Resume"). */
  secondary: "border border-border text-foreground hover:border-foreground",
  /** Accent outline (reference card "Details"). */
  accent: "border border-primary/50 text-accent hover:border-primary/70",
  /** Text-only (reference "Live demo ↗"). */
  ghost: "text-muted-foreground hover:text-accent",
};

const sizes: Record<Size, string> = {
  md: "px-7 py-3.5",
  sm: "px-5 py-2.5",
};

type CommonProps = {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  /** Icon element rendered after the label (or before with iconFirst). */
  icon?: ReactNode;
  iconFirst?: boolean;
  /** Looping ripple rings (primary CTA). */
  rings?: boolean;
  /** Wrap in <Magnetic> (fine pointers only). Number = strength, true = .35. */
  magnetic?: boolean | number;
  className?: string;
  "aria-label"?: string;
};

type LinkProps = CommonProps & {
  href: string;
  /** Open in a new tab (adds rel + sr-only note). Default: true for http(s) URLs. */
  external?: boolean;
  download?: boolean | string;
};

type ButtonProps = CommonProps & {
  href?: undefined;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
};

export type PillButtonProps = LinkProps | ButtonProps;

/**
 * Rounded pill CTA as a link (`href`) or a button (`onClick`). Internal routes
 * use next/link; mailto/tel/files/hash and external URLs use <a>.
 *
 * @example
 * <PillButton href="#projects" icon={<ArrowDown className="size-4" />} rings magnetic>View my work</PillButton>
 * <PillButton href={site.resume} variant="secondary" download>Resume</PillButton>
 * <PillButton onClick={open} variant="accent" size="sm">Details</PillButton>
 */
export function PillButton(props: PillButtonProps) {
  const {
    children,
    variant = "primary",
    size = "md",
    icon,
    iconFirst = false,
    rings = false,
    magnetic = false,
    className,
  } = props;

  const classes = cn(base, variants[variant], variant !== "ghost" && sizes[size], className);
  const content = (
    <>
      {rings && <PingRings />}
      {iconFirst && icon}
      <span>{children}</span>
      {!iconFirst && icon}
    </>
  );

  let el: ReactNode;
  if (props.href !== undefined) {
    const { href, download } = props;
    const isHttp = /^https?:\/\//.test(href);
    const external = props.external ?? isHttp;
    const isRoute = href.startsWith("/") && !/\.[a-z0-9]+$/i.test(href.split(/[?#]/)[0]);
    if (isRoute && !external && !download) {
      el = (
        <Link href={href} className={classes} aria-label={props["aria-label"]}>
          {content}
        </Link>
      );
    } else {
      el = (
        <a
          href={href}
          className={classes}
          aria-label={props["aria-label"]}
          download={download}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {content}
          {external && <span className="sr-only"> (opens in new tab)</span>}
        </a>
      );
    }
  } else {
    el = (
      <button
        type={props.type ?? "button"}
        onClick={props.onClick}
        disabled={props.disabled}
        className={cn(classes, "disabled:opacity-40")}
        aria-label={props["aria-label"]}
      >
        {content}
      </button>
    );
  }

  if (!magnetic) return el;
  return <Magnetic strength={typeof magnetic === "number" ? magnetic : 0.35}>{el}</Magnetic>;
}
