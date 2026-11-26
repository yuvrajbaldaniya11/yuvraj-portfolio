import type { ReactNode } from "react";
import { FileUser, Mail } from "lucide-react";
import { site } from "@/content/site";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { Reveal } from "@/components/motion/Reveal";
import { Stagger } from "@/components/motion/Stagger";
import { SplitHeadline } from "./contact/SplitHeadline";
import { LocalTime } from "./contact/LocalTime";
import { ContactForm } from "./contact/ContactForm";

type Social = { label: string; href: string; icon: ReactNode; external: boolean; note?: string };

const icon = "size-5 text-foreground transition-colors group-hover:text-primary";

function socials(): Social[] {
  const list: Social[] = [
    { label: "GitHub", href: site.social.github, icon: <BrandIcon name="github" outline className={icon} />, external: true },
  ];
  if (site.social.linkedin) {
    list.push({ label: "LinkedIn", href: site.social.linkedin, icon: <BrandIcon name="linkedin" outline className={icon} />, external: true });
  }
  list.push({ label: "Email", href: `mailto:${site.email}`, icon: <Mail className={icon} aria-hidden="true" />, external: false });
  if (site.resume) {
    list.push({
      label: "Resume",
      href: site.resume,
      icon: <FileUser className={icon} aria-hidden="true" />,
      external: true,
      note: "PDF",
    });
  }
  return list;
}

/**
 * 10 Get In Touch: split-text headline, magnetic mailto CTA with rings, local
 * clock, social tiles, and the message form (reference: its contact block plus
 * "Tell me what you're building").
 */
export function ContactSection() {
  // No cv-auto here: its paint containment hard-clipped the Say Hello ping
  // rings at the section edge (reference defect CT04), and the last section
  // is cheap to render.
  return (
    <section id="contact" aria-labelledby="contact-title" className="rule-t py-20 md:py-28">
      <div>
        <SectionHeading number={10} title="Get In Touch" titleId="contact-title" />
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <Reveal y={22} duration={0.6} once={false}>
            <SplitHeadline lines={["Got a project?", "Let's talk."]} className="display-lg max-w-[16ch]" />
            <p className="mt-6 max-w-xl leading-relaxed text-muted-foreground">
              Have an app idea or a role in mind? I&apos;d like to hear about it. Use the form, or email me
              directly — either reaches the same inbox.
            </p>
            <div className="mt-8 flex flex-col items-start gap-5">
              <PillButton
                href={`mailto:${site.email}`}
                rings
                magnetic={0.25}
                icon={<Mail className="size-[16px]" aria-hidden="true" />}
                className="gap-2.5 px-8 py-4 text-base font-bold"
              >
                Say Hello
              </PillButton>
              <p className="mono-label text-muted-foreground">
                or write to{" "}
                <a
                  href={`mailto:${site.email}`}
                  className="break-all text-foreground underline-offset-4 transition-colors hover:text-accent hover:underline"
                >
                  {site.email}
                </a>
              </p>
              <LocalTime className="mono-label text-muted-foreground" />
            </div>
            <div className="rule-t mt-10 pt-8">
              <Stagger as="ul" itemAs="li" className="flex flex-wrap gap-4" step={0.05} duration={0.3} y={0} scale={0.8}>
                {socials().map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    title={s.label}
                    aria-label={`${s.label}${s.note ? ` (${s.note})` : ""}${s.external ? " (opens in new tab)" : `: ${site.email}`}`}
                    {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group block rounded-lg border border-border/50 bg-card p-3 shadow-lg transition-all duration-150 hover:-translate-y-[2px] hover:scale-110 hover:border-primary/50 hover:bg-primary/10 hover:shadow-primary/20 active:scale-95"
                  >
                    {s.icon}
                  </a>
                ))}
              </Stagger>
            </div>
          </Reveal>

          <Reveal y={22} duration={0.6} delay={0.1} once={false}>
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
