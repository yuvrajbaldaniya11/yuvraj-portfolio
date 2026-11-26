import { Suspense } from "react";
import { notFound } from "next/navigation";
import { additionalProjects, featuredProjects, getProject, projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { site } from "@/content/site";
import { buildMetadata } from "@/lib/seo";
import { ProjectDetail } from "@/components/work/ProjectDetail";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { META_DESCRIPTION_MAX, metaDescription } from "@/components/seo/description";

/** Featured first, then additional — the same order as /works. */
const ordered = [...featuredProjects, ...additionalProjects];

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/works/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return buildMetadata({ title: "Project not found", path: "/works", noIndex: true });
  return buildMetadata({
    title: project.title,
    description: projectDescription(project),
    path: `/works/${project.slug}`,
  });
}

/**
 * The verified description on its own (the tagline repeats it), signed when
 * there is room, fitted to the ~155 characters search results show.
 */
function projectDescription(project: Project) {
  const signed = `${project.verifiedDescription} Case study by ${site.name}.`;
  return metaDescription(signed.length <= META_DESCRIPTION_MAX ? signed : project.verifiedDescription);
}

/** Same category first, then featured projects, 3 at most. */
function relatedTo(project: Project) {
  const others = ordered.filter((p) => p.slug !== project.slug);
  const sameCategory = others.filter((p) => p.category === project.category);
  const featured = others.filter((p) => p.featured && p.category !== project.category);
  return [...sameCategory, ...featured].slice(0, 3);
}

export default function ProjectPage({ params }: PageProps<"/works/[slug]">) {
  // Params are URL data: keep them inside Suspense so the route's shared shell
  // stays instant. Unknown slugs get their 404 status from proxy.ts.
  return (
    <Suspense fallback={<main id="main" className="min-h-screen" />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}

async function ProjectContent({ params }: Pick<PageProps<"/works/[slug]">, "params">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", path: "/" },
          { name: "Work", path: "/works" },
          { name: project.title, path: `/works/${project.slug}` },
        ]}
      />
      <ProjectDetail
        project={project}
        number={ordered.indexOf(project) + 1}
        total={ordered.length}
        related={relatedTo(project)}
      />
    </>
  );
}
