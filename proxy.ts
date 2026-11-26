import { NextResponse, type NextRequest } from "next/server";
import { projects } from "@/content/projects";
import { notes } from "@/content/notes";

const slugsBySection: Record<string, Set<string>> = {
  works: new Set(projects.map((p) => p.slug)),
  notes: new Set(notes.map((n) => n.slug)),
};

// With Cache Components the /works/[slug] and /notes/[slug] shells stream
// before notFound() can set the status, so unknown slugs are rewritten to an
// unmatched path here to get a real HTTP 404 (rendered by app/not-found.tsx).
export function proxy(request: NextRequest) {
  const [, section, slug] = request.nextUrl.pathname.split("/");
  const known = slugsBySection[section];
  if (known && slug && !known.has(slug)) {
    return NextResponse.rewrite(new URL("/__not-found", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/works/:slug+", "/notes/:slug+"],
};
