import type { ReactNode } from "react";
import { Briefcase, GraduationCap } from "lucide-react";
import { education, experience } from "@/content/experience";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/motion/Reveal";

/** "August 2021" → "AUG 2021"; "Present" → "PRESENT". */
const short = (d: string) => {
  const [m, y] = d.split(" ");
  return (y ? `${m.slice(0, 3)} ${y}` : m).toUpperCase();
};

type Row = {
  key: string;
  icon: ReactNode;
  title: string;
  sub: string;
  from: string;
  to: string;
  start: string;
  end: string | null;
  note?: string;
};

function Column({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div>
      <h3 className="stretch-108 mb-6 text-xl font-extrabold">{title}</h3>
      <ul>
        {rows.map((r, i) => (
          <Reveal
            as="li"
            key={r.key}
            y={16}
            duration={0.45}
            delay={i * 0.06}
            once={false}
            className="flex items-start gap-3.5 py-4 rule-t first:pt-0"
          >
            <span className="mt-0.5 text-accent">{r.icon}</span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold leading-snug">{r.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{r.sub}</p>
              <p className="mono-label mt-1.5 uppercase text-accent">
                <time dateTime={r.start}>{r.from}</time> – {r.end ? <time dateTime={r.end}>{r.to}</time> : r.to}
              </p>
              {r.note && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.note}</p>}
            </div>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}

/** 08 Background: education (reference left column) + a compact career list. */
export function Background() {
  const icon = "size-5";
  const edu: Row[] = education.map((e) => ({
    key: e.degree,
    icon: <GraduationCap className={icon} aria-hidden="true" />,
    title: e.degree,
    sub: e.institution,
    from: short(e.start),
    to: short(e.end),
    start: e.startISO,
    end: e.endISO,
    note: e.summary,
  }));
  const work: Row[] = experience.map((x) => ({
    key: `${x.company}-${x.startISO}`,
    icon: <Briefcase className={icon} aria-hidden="true" />,
    title: x.role,
    sub: `${x.company} · ${x.location}`,
    from: short(x.start),
    to: short(x.end),
    start: x.startISO,
    end: x.endISO,
  }));

  return (
    <section id="background" aria-labelledby="background-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={8}
          title="Background"
          titleId="background-title"
          subtitle="Education and where I have worked"
        />
        <div className="grid gap-10 md:grid-cols-2 md:gap-16">
          <Column title="Education" rows={edu} />
          <Column title="Career" rows={work} />
        </div>
      </div>
    </section>
  );
}
