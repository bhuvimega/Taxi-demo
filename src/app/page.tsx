import type { Metadata } from "next";
import HeroBooking from "@/features/marketing/components/home/HeroBooking";
import ServicesSection from "@/features/marketing/components/home/ServicesSection";
import TrustFeatures from "@/features/marketing/components/home/TrustFeatures";
import WhyChooseUs from "@/features/marketing/components/home/WhyChooseUs";
import HowItWorks from "@/features/marketing/components/home/HowItWorks";
import FleetSection from "@/features/marketing/components/home/FleetSection";
import AboutSection from "@/features/marketing/components/home/AboutSection";
import PackagesSection from "@/features/marketing/components/home/PackagesSection";
import Testimonials from "@/features/marketing/components/home/Testimonials";
import PressSection from "@/features/marketing/components/home/PressSection";
import AppDownload from "@/features/marketing/components/home/AppDownload";
import FaqSection from "@/features/marketing/components/home/FaqSection";
import CtaBanner from "@/features/marketing/components/home/CtaBanner";

export const metadata: Metadata = {
  title: "Best Outstation Cabs & Airport Taxi Service in Bangalore",
  description:
    "Book the best outstation cabs and airport taxi service in Bangalore with Gocabxi. Enjoy comfortable rides, professional drivers and transparent fares.",
};

export default function HomePage() {
  return (
    <>
      <HeroBooking />

      <TrustFeatures />
      <ServicesSection />
      <WhyChooseUs />
      <HowItWorks />
      <FleetSection />
      <AboutSection />
      <PackagesSection />
      <Testimonials />
      <PressSection />
      <AppDownload />
      <FaqSection />
      <CtaBanner />
    </>
  );
}
