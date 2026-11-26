import type { CSSProperties } from "react";
import Image from "next/image";
import type { Project } from "@/content/types";
import { cn } from "@/lib/utils";

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Project cover. Uses `project.image` when the owner has supplied one;
 * otherwise renders a generated typographic poster (outlined title, mono meta,
 * concentric rings seeded by the slug). Abstract on purpose: no fake app UI.
 * Deterministic, so server and client markup match.
 */
export function ProjectCover({
  project,
  number,
  total,
  className,
  priority = false,
}: {
  project: Project;
  /** 1-based position in the full project list, for the "P·05 / 16" label. */
  number?: number;
  total?: number;
  className?: string;
  priority?: boolean;
}) {
  const frame = "relative overflow-hidden border border-border bg-card aspect-[4/3] sm:aspect-[2/1]";

  if (project.image) {
    return (
      <div className={cn(frame, className)}>
        <Image
          src={project.image}
          alt={`${project.title} cover`}
          fill
          priority={priority}
          sizes="(min-width: 1075px) 998px, calc(100vw - 40px)"
          className="object-cover"
        />
      </div>
    );
  }

  const h = hash(project.slug);
  const rings = 5 + (h % 4);
  const gap = 26 + ((h >>> 3) % 14);
  const cx = 300 + ((h >>> 7) % 90);
  const cy = 150 + ((h >>> 11) % 60);
  // Accent dot sits on one of the rings, up and to the left of the centre so it stays in frame.
  const dotAngle = (200 + ((h >>> 15) % 50)) * (Math.PI / 180);
  const maxRing = Math.max(1, Math.min(rings, Math.floor((cy - 15) / gap)));
  const dotR = gap * (1 + ((h >>> 19) % maxRing));
  const dotX = Math.round(cx + Math.cos(dotAngle) * dotR);
  const dotY = Math.round(cy + Math.sin(dotAngle) * dotR);

  const longest = Math.max(...project.title.split(/\s+/).map((w) => w.length));
  const titleStyle = {
    fontSize: `min(11cqw, ${(84 / (longest * 0.8)).toFixed(2)}cqw)`,
    "--outline-alpha": 0.7,
    "--outline-width": "1.5px",
  } as CSSProperties;

  return (
    <div aria-hidden="true" className={cn(frame, "@container select-none", className)}>
      <div className="absolute inset-0 [background-image:radial-gradient(hsl(var(--muted-foreground)/.18)_1px,transparent_1.5px)] [background-size:1.2rem_1.2rem] [mask-image:linear-gradient(115deg,black,transparent_70%)]" />
      <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {Array.from({ length: rings }, (_, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={gap * (i + 1)}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeOpacity={Number((0.32 - i * (0.24 / rings)).toFixed(3))}
            strokeWidth={0.6}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <circle cx={dotX} cy={dotY} r={3} fill="hsl(var(--primary))" />
      </svg>
      <div className="relative flex h-full flex-col justify-between p-5 md:p-8">
        <div className="mono-label flex items-start justify-between gap-4">
          <span className="text-accent">
            {number ? `P·${String(number).padStart(2, "0")}${total ? ` / ${total}` : ""}` : "PROJECT"}
          </span>
          <span className="text-right uppercase text-muted-foreground">{project.category}</span>
        </div>
        <p
          className="text-outline-primary max-w-full font-extrabold uppercase leading-[0.9] tracking-tight stretch-115"
          style={titleStyle}
        >
          {project.title}
        </p>
        <p className="mono-label truncate text-muted-foreground">{project.tags.join(" · ")}</p>
      </div>
    </div>
  );
}
