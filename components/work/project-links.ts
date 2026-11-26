import type { Project } from "@/content/types";

export type ProjectOutLink = {
  kind: "repo" | "live" | "store";
  label: string;
  href: string;
};

/**
 * "Category · context" meta line without repeated parts: UnifiedClubs is
 * category "Client" with context "Avatari Infotech · Client", which reads
 * "Client · Avatari Infotech" rather than repeating "Client".
 */
export function projectMeta(project: Project) {
  const parts = [project.category, ...project.context.split(" · ")];
  return parts.filter((p, i) => parts.findIndex((q) => q.toLowerCase() === p.toLowerCase()) === i).join(" · ");
}

const isGitHub = (href: string) => /^https:\/\/github\.com\//.test(href);

/**
 * Every real external link a project has (repos, live URL, store pages), in
 * display order. Empty when nothing is confirmed — callers render no link then.
 */
export function projectLinks(project: Project): ProjectOutLink[] {
  const links: ProjectOutLink[] = [];
  const single = project.repoUrls.length === 1;
  for (const r of project.repoUrls) {
    links.push({
      kind: "repo",
      label: single && isGitHub(r.href) ? "GitHub" : r.label,
      href: r.href,
    });
  }
  if (project.liveUrl) links.push({ kind: "live", label: "Live demo", href: project.liveUrl });
  if (project.storeUrls.playStore) links.push({ kind: "store", label: "Google Play", href: project.storeUrls.playStore });
  if (project.storeUrls.appStore) links.push({ kind: "store", label: "App Store", href: project.storeUrls.appStore });
  return links;
}
