import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/home/Hero";
import { NameMarquee } from "@/components/home/NameMarquee";
import { CapabilityMarquee } from "@/components/home/CapabilityMarquee";
import { Stats } from "@/components/home/Stats";
import { ShipPipeline } from "@/components/home/ShipPipeline";
import { SelectedWork } from "@/components/home/SelectedWork";
import { StoreApps } from "@/components/home/StoreApps";
import { AllWork } from "@/components/home/AllWork";
import { Capabilities } from "@/components/home/Capabilities";
import { ExperienceSection } from "@/components/home/ExperienceSection";
import { EngineeringNotes } from "@/components/home/EngineeringNotes";
import { Background } from "@/components/home/Background";
import { FunAndGames } from "@/components/home/FunAndGames";
import { ContactSection } from "@/components/home/ContactSection";
import { OutlineMarquee } from "@/components/home/OutlineMarquee";
import { HashLanding } from "@/components/home/HashLanding";
import { Guide } from "@/components/guide/Guide";

/**
 * Home. Section order follows the reference portfolio: a deep dive into what
 * the owner actually does, then the work at phone size, the work itself, the
 * app portfolio, the full index, the stack, experience, writing and contact.
 *
 * Numbering (SectionHeading `number`) is 01–11 top to bottom; keep it in step
 * when inserting a section, and add a `--cis` placeholder height in
 * app/globals.css for anything with `cv-auto`.
 */
export default function Home() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="container-page outline-none">
        <Hero />
        <NameMarquee />
        <CapabilityMarquee />
        <Stats />
        <ShipPipeline />
        <SelectedWork />
        <StoreApps />
        <AllWork />
        <Capabilities />
        <ExperienceSection />
        <EngineeringNotes />
        <Background />
        <FunAndGames />
        <ContactSection />
      </main>
      <OutlineMarquee />
      <Footer />
      <HashLanding />
      <Guide />
    </>
  );
}
