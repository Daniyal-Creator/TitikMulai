import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ApproachCarousel } from "@/components/ApproachCarousel";
import { DiscoverGrid } from "@/components/DiscoverGrid";
import { TravelSection } from "@/components/TravelSection";
import { FeaturesAccordion } from "@/components/FeaturesAccordion";
import { ReportShowcase } from "@/components/ReportShowcase";
import { Footer } from "@/components/Footer";
import { CustomCursor } from "@/components/CustomCursor";
import { ScrollProgress } from "@/components/ScrollProgress";
import { Marquee } from "@/components/Marquee";

export default function Home() {
  return (
    <>
      <CustomCursor />
      <ScrollProgress />
      <Navbar />
      <main>
        <Hero />
        <Marquee />
        <ApproachCarousel />
        <DiscoverGrid />
        <TravelSection />
        <FeaturesAccordion />
        <ReportShowcase />
      </main>
      <Footer />
    </>
  );
}
