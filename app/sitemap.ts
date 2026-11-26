import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { notes } from "@/content/notes";
import { absoluteUrl } from "@/lib/seo";

const PAGES = ["/", "/works", "/notes", "/about", "/experience", "/contact", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: absoluteUrl(path), priority: path === "/" ? 1 : 0.8 })),
    ...projects.map((p) => ({ url: absoluteUrl(`/works/${p.slug}`), priority: p.featured ? 0.7 : 0.5 })),
    ...notes.map((n) => ({ url: absoluteUrl(`/notes/${n.slug}`), priority: n.featured ? 0.7 : 0.6 })),
  ];
}
