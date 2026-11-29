import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';

import { useAuth } from '../../contexts/AuthContext';
import LandingNavbar from '../../components/landing/LandingNavbar';
import BillingToggle from '../../components/pricing/BillingToggle';
import PricingCard from '../../components/pricing/PricingCard';
import PricingFaq from '../../components/pricing/PricingFaq';

const footerLink =
  'rounded-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'annual'
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const handlePlanSelect = () => {
    // Signed-in users go to the dashboard, everyone else to sign up
    navigate(user ? '/dashboard' : '/register');
  };

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      description: 'Essential audio extraction for individuals and tests.',
      monthlyPrice: 0,
      annualPrice: 0,
      period: 'forever free',
      cta: user ? 'Current Plan' : 'Start Free',
      isPopular: false,
      features: [
        'Up to 30 mins audio/video per month',
        'Direct YouTube URL processing',
        'Timecoded segment inspector',
        'Clean .TXT document exports',
        'HTTP-only cookie session protection',
      ],
    },
    {
      id: 'pro',
      name: 'Pro Studio',
      description: 'Full capabilities for creators, editors, and podcasts.',
      monthlyPrice: 29,
      annualPrice: 22,
      period: '/ month',
      cta: user ? 'Upgrade Workspace' : 'Get Started with Pro',
      isPopular: true,
      features: [
        'Unlimited audio & video transcriptions',
        'High-priority Whisper AI queue',
        '.SRT & .VTT subtitle file exports',
        'Long file uploads up to 500MB',
        'Multi-lingual speech auto-detection',
        'Fast keyword search inside transcripts',
      ],
    },
    {
      id: 'enterprise',
      name: 'Studio Scale',
      description: 'Dedicated infrastructure for high-volume video teams.',
      monthlyPrice: 89,
      annualPrice: 72,
      period: '/ month',
      cta: user ? 'Contact for Scale' : 'Start Studio Scale',
      isPopular: false,
      features: [
        'Everything in Pro Studio',
        'Bulk file drag-and-drop batching',
        'Dedicated API processing throughput',
        'Custom domain & team workspace access',
        'Direct developer email support',
      ],
    },
  ];

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-hidden bg-canvas font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      {/* One quiet light source */}
      <div aria-hidden="true" className="page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]" />

      <LandingNavbar />

      <main className="mx-auto max-w-[1080px] px-6 pb-24 pt-36">
        {/* Header */}
        <header className="mx-auto max-w-[680px] text-center">
          <motion.p
            {...enter(0)}
            className="inline-flex items-center gap-2 rounded-full bg-ink/[0.05] px-3.5 py-1.5 text-[13px] text-ink-muted"
          >
            <span>Predictable pricing</span>
            <span className="text-ink-faint" aria-hidden="true">
              •
            </span>
            <span className="text-success">Cancel anytime</span>
          </motion.p>

          <motion.h1
            {...enter(0.05)}
            className="mt-7 text-[38px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[56px]"
          >
            Simple, transparent pricing for audio intelligence.
          </motion.h1>

          <motion.p {...enter(0.1)} className="mt-5 text-[17px] leading-[1.6] text-ink-muted">
            Generate high-accuracy transcripts and export ready-to-use subtitles for your video editing workflow.
          </motion.p>
        </header>

        {/* Monthly / Annual */}
        <motion.div {...enter(0.15)} className="mt-10 flex justify-center">
          <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
        </motion.div>

        {/* Plans */}
        <motion.div {...enter(0.2)} className="mt-12 grid grid-cols-1 gap-x-4 gap-y-10 md:grid-cols-3">
          {plans.map((plan) => (
            <PricingCard key={plan.id} plan={plan} billingCycle={billingCycle} onSelect={handlePlanSelect} />
          ))}
        </motion.div>

        {/* FAQ */}
        <div id="faq" className="mx-auto mt-28 max-w-[760px] scroll-mt-24">
          <PricingFaq />
        </div>
      </main>

      <footer className="px-6 py-8 text-[13px] text-ink-faint">
        <div className="mx-auto flex max-w-[1080px] flex-col items-center justify-between gap-4 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Audio Intel</p>
          <nav aria-label="Footer" className="flex items-center gap-6">
            <Link to="/" className={footerLink}>
              Home
            </Link>
            <Link to="/contact" className={footerLink}>
              Contact
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}