import { site } from "@/content/site";
import { education, experience } from "@/content/experience";
import { coreStack } from "@/content/skills";

type JsonLdData = Record<string, unknown>;

/**
 * Renders a JSON-LD <script>. `<` is escaped so string values cannot close
 * the tag (Next.js JSON-LD guide).
 *
 * @example <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", … }} />
 */
export function JsonLd({ data }: { data: JsonLdData }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export const PERSON_ID = `${site.url}/#person`;
export const WEBSITE_ID = `${site.url}/#website`;

const [locality, region] = site.location.split(",").map((s) => s.trim());
const current = experience.find((e) => e.current);
// "Bhagwan Mahavir University (BMU), Surat" → "Bhagwan Mahavir University"
const school = education[0]?.institution.replace(/\s*\(.*$/, "");

export const personJsonLd: JsonLdData = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: site.name,
  url: site.url,
  jobTitle: "React Native Developer",
  email: `mailto:${site.email}`,
  address: {
    "@type": "PostalAddress",
    addressLocality: locality,
    addressRegion: region,
    addressCountry: "IN",
  },
  ...(school ? { alumniOf: { "@type": "CollegeOrUniversity", name: school } } : {}),
  ...(current ? { worksFor: { "@type": "Organization", name: current.company } } : {}),
  knowsAbout: coreStack,
  sameAs: [site.social.github, site.social.linkedin].filter(Boolean),
};

export const websiteJsonLd: JsonLdData = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: site.url,
  name: site.name,
  description: site.description,
  inLanguage: "en",
  author: { "@id": PERSON_ID },
  publisher: { "@id": PERSON_ID },
};

/** Person + WebSite graph. Rendered once in the root layout, so it is on every page. */
export function SiteJsonLd() {
  return <JsonLd data={{ "@context": "https://schema.org", "@graph": [personJsonLd, websiteJsonLd] }} />;
}

/** BreadcrumbList for interior pages: [{ name, path }] in order, Home first. */
export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.name,
          item: new URL(item.path, site.url).toString(),
        })),
      }}
    />
  );
}
