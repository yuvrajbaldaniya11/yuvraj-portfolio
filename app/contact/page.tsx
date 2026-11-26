import type { ReactNode } from "react";
import Link from "next/link";
import { site } from "@/content/site";
import { buildMetadata } from "@/lib/seo";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { proseLink } from "@/components/doc/link-styles";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";

export const metadata = buildMetadata({
  title: "Contact",
  description: `Contact ${site.name}, ${site.role} based in ${site.location}. Email is the fastest way to reach me.`,
  path: "/contact",
});

const [emailUser, emailDomain] = site.email.split("@");
const githubHandle = site.social.github.replace(/^https?:\/\/(www\.)?/, "");
// Standalone row links (the row label gives context): underline on hover only.
// 44px tap target inside the 1-line rows without changing the row height.
const rowLink = "text-accent underline-offset-4 hover:underline inline-flex min-h-11 items-center -my-2.5";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rule-t grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <dt className="mono-label pt-0.5 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export default function ContactPage() {
  return (
    <DocLayout
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Contact" }]}
      eyebrow={`CONTACT · ${site.city.toUpperCase()} · ${site.timezone.toUpperCase()}`}
      title="Get in touch"
      dek="Email is the fastest way to reach me."
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]}
      />

      <div className="mt-12">
        <p className="mono-label text-muted-foreground">EMAIL</p>
        <a
          href={`mailto:${site.email}`}
          // 1.25rem floor keeps the address on one line in the 280px column at 320px. If it
          // must wrap (zoom, longer address), it breaks after the "@", never mid-domain.
          className="mt-1 inline-block py-2 text-[clamp(1.25rem,4vw,2.75rem)] leading-tight font-extrabold tracking-tight [overflow-wrap:break-word] text-accent decoration-2 underline-offset-[0.2em] stretch-106 hover:underline"
        >
          {emailUser}@<wbr />
          {emailDomain}
        </a>
      </div>

      <DocSection id="elsewhere" title="Elsewhere">
        <dl className="mt-6 border-b border-border">
          <Row label="GITHUB">
            <ExternalLink href={site.social.github} className={rowLink}>
              {githubHandle}
            </ExternalLink>
          </Row>
          {site.social.linkedin && (
            <Row label="LINKEDIN">
              <ExternalLink href={site.social.linkedin} className={rowLink}>
                LinkedIn profile
              </ExternalLink>
            </Row>
          )}
          {site.resume && (
            <Row label="RESUME">
              <a href={site.resume} download className={rowLink}>
                Download PDF
              </a>
            </Row>
          )}
          <Row label="LOCATION">
            <span className="text-muted-foreground">{site.location}</span>
          </Row>
          <Row label="TIMEZONE">
            <span className="text-muted-foreground">{site.timezone}</span>
          </Row>
        </dl>
        <p className="mt-6 leading-relaxed text-muted-foreground">
          Prefer to type it out here? The{" "}
          <Link href="/#contact" className={proseLink}>
            message form on the home page
          </Link>{" "}
          reaches the same inbox. Otherwise write to me directly at{" "}
          <a href={`mailto:${site.email}`} className={proseLink}>
            {site.email}
          </a>
          .
        </p>
      </DocSection>
    </DocLayout>
  );
}
