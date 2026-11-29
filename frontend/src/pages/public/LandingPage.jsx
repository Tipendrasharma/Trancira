import LandingNavbar from '../../components/landing/LandingNavbar';
import HeroSection from '../../components/landing/HeroSection';
import HowItWorks from '../../components/landing/HowItWorks';
import SpeechToTranscript from '../../components/landing/SpeechToTranscript';
import WhatYouCanDo from '../../components/landing/WhatYouCanDo';
import UseCases from '../../components/landing/UseCases';
import PrivacySection from '../../components/landing/PrivacySection';
import ConversionSection from '../../components/landing/ConversionSection';
import PricingFaq from '../../components/pricing/PricingFaq';

export default function LandingPage() {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-canvas font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      {/* Two quiet light sources: one behind the hero, one lower down */}
      <div
        aria-hidden="true"
        className="page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-12%] top-[1500px] -z-10 h-[520px] w-[520px] rounded-full bg-accent/[0.06] blur-[140px]"
      />

      <LandingNavbar />

      <main>
        <HeroSection />
        <SpeechToTranscript />
        <HowItWorks />
        <WhatYouCanDo />
        <UseCases />
        <PrivacySection />

        <section id="faq" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28">
          <PricingFaq />
        </section>

        <ConversionSection />
      </main>
    </div>
  );
}