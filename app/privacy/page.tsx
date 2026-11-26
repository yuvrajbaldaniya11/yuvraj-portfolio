import { site } from "@/content/site";
import { buildMetadata } from "@/lib/seo";
import { DocLayout, DocSection } from "@/components/ui/DocLayout";
import { proseLink } from "@/components/doc/link-styles";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";

export const metadata = buildMetadata({
  title: "Privacy",
  description: `What ${site.name}'s portfolio does with the information you send through the contact form, and what it stores in your browser.`,
  path: "/privacy",
});

/**
 * Privacy note (the reference links one from its footer). Written against what
 * this codebase actually does — the contact server action in app/actions/contact.ts
 * and the theme keys in lib/theme.ts. Update it when either changes.
 */
export default function PrivacyPage() {
  return (
    <DocLayout
      breadcrumb={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
      eyebrow="PRIVACY"
      title="What this site does with your data"
      titleMaxCh={20}
      dek="Short version: it takes what you type into the contact form, emails it to me, and keeps nothing else."
    >
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Privacy", path: "/privacy" },
        ]}
      />

      <DocSection id="form" title="The contact form">
        <p className="mt-6 leading-relaxed text-muted-foreground">
          The form on the home page collects three things: your name, your email address and your message.
          They are sent to this site&apos;s server, checked, and forwarded by email to{" "}
          <a href={`mailto:${site.email}`} className={proseLink}>
            {site.email}
          </a>
          . Your email address is set as the reply-to address so I can answer you.
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Delivery goes through{" "}
          <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className={proseLink}>
            Resend
          </a>
          , an email provider, which processes the message in order to send it. Nothing is written to a
          database, and there is no newsletter or mailing list to be added to. If email delivery is not
          configured on the deployment you are using, the form says so and offers to open your own mail
          client instead — in that case nothing reaches this site&apos;s server at all.
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          To stop automated spam, the server briefly keeps the IP address a submission came from in memory,
          to count recent submissions. It is not written to disk, not logged alongside your message, and is
          discarded when the server restarts.
        </p>
      </DocSection>

      <DocSection id="browser" title="What is stored in your browser">
        <p className="mt-6 leading-relaxed text-muted-foreground">
          Three preferences, kept in your browser&apos;s local storage so the site looks the way you left
          it: light or dark mode, the accent colour, and whether you have paused animations. They never
          leave your device, and clearing site data removes them.
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">
          There are no cookies, no analytics, no advertising or tracking scripts, and no embedded
          third-party widgets on this site.
        </p>
      </DocSection>

      <DocSection id="hosting" title="Hosting">
        <p className="mt-6 leading-relaxed text-muted-foreground">
          The site is served by a hosting provider that, like any web host, records standard request logs
          such as IP address, user agent and the page requested. Those logs are the host&apos;s, kept for
          their own operational and security purposes, and are not used here to build any profile of you.
        </p>
      </DocSection>

      <DocSection id="contact" title="Questions, or want your message deleted">
        <p className="mt-6 leading-relaxed text-muted-foreground">
          Email{" "}
          <a href={`mailto:${site.email}`} className={proseLink}>
            {site.email}
          </a>{" "}
          and I will delete our correspondence from my inbox on request.
        </p>
      </DocSection>
    </DocLayout>
  );
}
