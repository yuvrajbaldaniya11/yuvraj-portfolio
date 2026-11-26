import { renderOgImage } from "@/components/seo/OgImage";
import { site } from "@/content/site";

export const alt = `${site.name}: ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage();
}
