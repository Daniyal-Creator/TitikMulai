import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ApproachCarousel } from "@/components/ApproachCarousel";
import { DiscoverGrid } from "@/components/DiscoverGrid";
import { TravelSection } from "@/components/TravelSection";
import { FeaturesAccordion } from "@/components/FeaturesAccordion";
import { ReportShowcase } from "@/components/ReportShowcase";
import { FaqSection } from "@/components/FaqSection";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <FeaturesAccordion />
        <DiscoverGrid />
        <TravelSection />
        <ApproachCarousel />
        <ReportShowcase />
        <FaqSection />
      </main>
      <Footer />
    </>
  );
}
