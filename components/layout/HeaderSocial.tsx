import { Mail } from "lucide-react";
import { site } from "@/content/site";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { cn } from "@/lib/utils";

/** GitHub (+ LinkedIn when set) + email icon links shared by header and mobile menu. */
export function HeaderSocial({ itemClassName, iconClassName }: { itemClassName: string; iconClassName: string }) {
  const item = cn("inline-flex items-center justify-center text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground", itemClassName);
  return (
    <>
      <a href={site.social.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub (opens in new tab)" className={item}>
        <BrandIcon name="github" className={iconClassName} />
      </a>
      {site.social.linkedin && (
        <a href={site.social.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in new tab)" className={item}>
          <BrandIcon name="linkedin" className={iconClassName} />
        </a>
      )}
      <a href={`mailto:${site.email}`} aria-label={`Email ${site.email}`} className={item}>
        <Mail className={iconClassName} aria-hidden="true" />
      </a>
    </>
  );
}
