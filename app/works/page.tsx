import { ArrowLeft } from "lucide-react";
import { additionalProjects, featuredProjects } from "@/content/projects";
import { buildMetadata } from "@/lib/seo";
import { Reveal } from "@/components/motion/Reveal";
import { WorkGrid } from "@/components/work/WorkGrid";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { IntentPrefetchLink } from "@/components/doc/IntentPrefetchLink";

const lede =
  "Mobile apps, client work and full-stack projects, featured first. Open any card for the short version, or read the case study.";

export const metadata = buildMetadata({
  title: "Selected Work",
  description: lede,
  path: "/works",
});

const all = [...featuredProjects, ...additionalProjects];

export default function WorksPage() {
  return (
    <main id="main" tabIndex={-1} className="min-h-screen outline-none">
      <div className="mx-auto max-w-6xl px-5 py-24 md:px-8 md:py-28">
        <Reveal y={20} duration={0.6} fade={false}>
          <IntentPrefetchLink
            href="/"
            className="mono-label relative mb-8 inline-flex uppercase items-center gap-2 text-muted-foreground transition-colors after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:text-accent"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to home
          </IntentPrefetchLink>
          <h1 className="display-lg">Selected Work</h1>
          <p className="mt-3 max-w-[64ch] text-muted-foreground">{lede}</p>
        </Reveal>
        <BreadcrumbJsonLd
          items={[
            { name: "Home", path: "/" },
            { name: "Work", path: "/works" },
          ]}
        />
        <h2 className="sr-only">All projects</h2>
        <WorkGrid projects={all} className="mt-12" />
      </div>
    </main>
  );
}
