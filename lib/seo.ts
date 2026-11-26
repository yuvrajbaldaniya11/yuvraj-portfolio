import type { Metadata } from "next";
import { site } from "@/content/site";

type BuildMetadataInput = {
  /** Page name, rendered as "{title} | Yuvraj Baldaniya". Omit for the home page (site.title). */
  title?: string;
  description?: string;
  /** Route path for the canonical URL, e.g. "/about". Defaults to "/". */
  path?: string;
  /**
   * OG image path or absolute URL. Omitted → the site card from app/opengraph-image.tsx
   * (a route's own opengraph-image file still takes precedence over this).
   */
  image?: string;
  type?: "website" | "article" | "profile";
  noIndex?: boolean;
};

// A page-level `openGraph`/`twitter` object replaces the root one, which drops the
// root file-based images, so every page names the generated site card explicitly.
// Next only adds its content hash to the file-convention URL on the segment that
// owns the file, so these explicit URLs carry a manual version instead: bump
// CARD_VERSION whenever app/opengraph-image.tsx, app/twitter-image.tsx or
// components/seo/OgImage.tsx change, so social caches refetch the card.
const CARD_VERSION = "2";
const OG_ALT = `${site.name}: ${site.role}`;
const CARD = { width: 1200, height: 630, alt: OG_ALT, type: "image/png" };
const DEFAULT_OG_IMAGE = { url: `/opengraph-image?v=${CARD_VERSION}`, ...CARD };
const DEFAULT_TWITTER_IMAGE = { url: `/twitter-image?v=${CARD_VERSION}`, ...CARD };
/** Path of the generated site card (for JSON-LD `image`). */
export const SITE_CARD_PATH = DEFAULT_OG_IMAGE.url;

/**
 * Build page metadata with consistent title, canonical, Open Graph and Twitter
 * fields. Use in `export const metadata = buildMetadata({...})` or return it
 * from `generateMetadata`.
 */
export function buildMetadata({
  title,
  description = site.description,
  path = "/",
  image,
  type = "website",
  noIndex = false,
}: BuildMetadataInput = {}): Metadata {
  const fullTitle = title ? `${title} | ${site.name}` : site.title;
  const url = absoluteUrl(path);
  const ogImages = image ? [{ url: image }] : [DEFAULT_OG_IMAGE];
  const twitterImages = image ? [image] : [DEFAULT_TWITTER_IMAGE];

  return {
    title: { absolute: fullTitle },
    description,
    alternates: { canonical: url },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: site.name,
      locale: "en_US",
      type,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: twitterImages,
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Absolute URL on the canonical origin: absoluteUrl("/about"). */
export function absoluteUrl(path = "/") {
  return new URL(path, site.url).toString();
}

/** Title template for pages that set a plain `title` string instead of using buildMetadata. */
export const TITLE_TEMPLATE = `%s | ${site.name}`;

/** Root-layout defaults (metadataBase, title template, author, base OG). */
export const rootMetadata: Metadata = {
  metadataBase: new URL(site.url),
  ...buildMetadata(),
  title: { default: site.title, template: TITLE_TEMPLATE },
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  keywords: ["Yuvraj Baldaniya", "React Native developer", "Full stack developer", "Node.js", "Firebase", "Surat"],
};
