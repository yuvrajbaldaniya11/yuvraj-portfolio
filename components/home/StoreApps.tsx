import Link from "next/link";
import Image from "next/image";
import { liveProjects } from "@/content/projects";
import type { Project } from "@/content/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TechIcon } from "@/components/home/capabilities/TechIcon";
import { Stagger } from "@/components/motion/Stagger";

/**
 * 03 On the Stores — the reference's "apps live on the stores" shelf.
 *
 * Shows ONLY `storeStatus: "live"` projects, every one of which has a confirmed
 * store URL in content/projects.ts. Unreleased apps are deliberately excluded:
 * the owner's tracker lists 16 as not yet released, and a section titled
 * "live on the stores" must not pad itself with them. They appear in #all-work
 * with an "Incoming" chip instead.
 *
 * HONESTY NOTE: the reference prints install counts and star ratings per app.
 * Neither is recorded in the owner's tracker, so neither is shown, and
 * tests/home-sections.spec.ts fails the build if such a string ever appears here.
 */

/**
 * Two-character app mark used when no icon has been downloaded: initials for
 * multi-word titles ("Photo & Video Resizer" → "PV"), the first two letters for
 * single-word ones ("DocScanner" → "DO").
 */
function monogram(title: string) {
  const words = title.replace(/&/g, "").split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2);
}

const storeLink =
  "mono-label inline-flex items-center gap-1.5 rounded border border-primary/35 bg-primary/5 px-2 py-1 !text-[0.65rem] text-accent transition-colors hover:border-primary/60 hover:bg-primary/10";

function StoreLinks({ project }: { project: Project }) {
  const { playStore, appStore } = project.storeUrls;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {playStore && (
        <li>
          <a href={playStore} target="_blank" rel="noopener noreferrer" className={storeLink}>
            <TechIcon icon="googlePlay" className="size-3" />
            Google Play
            <span className="sr-only"> — {project.title} (opens in new tab)</span>
          </a>
        </li>
      )}
      {appStore && (
        <li>
          <a href={appStore} target="_blank" rel="noopener noreferrer" className={storeLink}>
            <TechIcon icon="appStore" className="size-3" />
            App Store
            <span className="sr-only"> — {project.title} (opens in new tab)</span>
          </a>
        </li>
      )}
    </ul>
  );
}

const bothStores = liveProjects.filter((p) => p.storeUrls.playStore && p.storeUrls.appStore).length;
/** Not every live app is company work — one is a freelance client delivery. */
const freelance = liveProjects.filter((p) => p.context.startsWith("Freelance")).length;
const inHouse = liveProjects.length - freelance;

const subtitle = [
  `${liveProjects.length} apps live on Google Play and the App Store`,
  freelance > 0
    ? `${inHouse} built at Avatari Infotech and ${freelance} delivered freelance`
    : "built and maintained at Avatari Infotech",
  bothStores > 0 ? `${bothStores} of them on both stores` : null,
]
  .filter(Boolean)
  .join(" — ") + ".";

export function StoreApps() {
  return (
    <section id="apps" aria-labelledby="apps-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={3}
          title="On the Stores"
          titleId="apps-title"
          subtitle={subtitle}
        />

        <Stagger
          as="ul"
          itemAs="li"
          step={0.05}
          y={16}
          duration={0.45}
          amount={0.1}
          className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3"
          itemClassName="bg-card"
        >
          {liveProjects.map((app) => (
            <div
              key={app.slug}
              className="group relative flex h-full gap-4 p-5 transition-colors hover:bg-primary/[0.04]"
            >
              {app.icon ? (
                <Image
                  src={app.icon}
                  alt=""
                  width={48}
                  height={48}
                  // Decorative: the app name is the adjacent heading.
                  aria-hidden="true"
                  className="size-12 shrink-0 rounded-xl border border-border object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="mono-label grid size-12 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 !text-sm font-semibold text-accent"
                >
                  {monogram(app.title)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-bold tracking-tight">
                  <Link
                    href={`/works/${app.slug}`}
                    className="transition-colors after:absolute after:inset-0 after:content-[''] hover:text-accent"
                  >
                    {app.title}
                  </Link>
                </h3>
                <p className="mono-label mt-0.5 truncate uppercase !text-[0.62rem] text-muted-foreground">
                  {app.category}
                  {app.year ? ` · ${app.year}` : ""}
                </p>
                <p className="mt-2 line-clamp-2 text-[0.8rem] leading-snug text-muted-foreground">
                  {app.tagline}
                </p>
                <div className="relative z-10 mt-3">
                  <StoreLinks project={app} />
                </div>
              </div>
            </div>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
