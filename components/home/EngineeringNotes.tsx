import { ArrowUpRight } from "lucide-react";
import { featuredNotes } from "@/content/notes";
import { getReadingTimes } from "@/lib/markdown/load";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PillButton } from "@/components/ui/PillButton";
import { NotesCarousel } from "./notes/NotesCarousel";

/** 07 Engineering Notes: featured articles in the reference Writing carousel, plus a link to /notes. */
export function EngineeringNotes() {
  return (
    <section id="notes" aria-labelledby="notes-title" className="rule-t cv-auto py-20 md:py-28">
      <div>
        <SectionHeading
          number={7}
          title="Engineering Notes"
          titleId="notes-title"
          subtitle="Technical articles on React Native, Firebase, mobile ads, Node.js and shipping apps to production."
        />
        <NotesCarousel notes={featuredNotes} minutes={getReadingTimes()} />
        <div className="mt-10 text-center">
          <PillButton
            href="/notes"
            variant="secondary"
            className="px-8"
            icon={<ArrowUpRight aria-hidden="true" className="size-4" />}
          >
            All notes
          </PillButton>
        </div>
      </div>
    </section>
  );
}
