

import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { 
  ShieldCheck, 
  CreditCard, 
  Globe, 
  Check, 
  X,
  ArrowRight, 
  Lightning,
  Sparkle
} from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import LandingNavbar from '../../components/landing/LandingNavbar';
import { paymentService } from '../../services/payment.service';
import BillingToggle from '../../components/pricing/BillingToggle';
import PricingFaq from '../../components/pricing/PricingFaq';

const footerLink =
  'rounded-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

export default function PricingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [pricingData, setPricingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'annual'
  const [paygHours, setPaygHours] = useState(5); // Default 5 hours

  // Backend auto-detects user country/IP
  useEffect(() => {
    paymentService.getPricingConfig()
      .then((res) => setPricingData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isAnnual = billingCycle === 'annual';

  const handlePlanSelect = (plan) => {
    // Logged-in user goes to dashboard billing, guest to register
    if (user) {
      navigate('/dashboard/pricing');
    } else {
      navigate('/register');
    }
  };

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
        };

  // Fallback defaults if backend loading
  const isIndia = pricingData ? pricingData.isIndia : true;
  const gateway = pricingData ? pricingData.gateway : 'razorpay';
  const symbol = isIndia ? '₹' : '$';

  const paygRate = isIndia ? 15 : 1;
  const paygTotal = paygHours * paygRate;
  const paygTotalMinutes = paygHours * 60;

  const plans = {
    free: {
      id: 'free',
      name: 'Starter',
      description: 'Essential audio extraction for individuals and tests.',
      priceDisplay: `${symbol}0`,
      periodNote: 'forever free',
      isCurrent: !!user,
      isPopular: false,
      cta: user ? 'Current Plan' : 'Start Free',
      features: [
        { text: 'Local Whisper Free Forever', available: true },
        { text: 'File upload up to 100 MB', available: true },
        { text: 'Audio & Video transcription', available: true },
        { text: 'TXT / SRT / VTT Download', available: true },
        { text: '10 min free Groq (fast)', available: true },
        { text: 'Fast Processing', available: false },
        { text: 'Priority Queue', available: false },
      ],
    },
    pro_monthly: {
      id: 'pro_monthly',
      name: 'Pro Studio',
      badge: 'Most popular',
      description: 'Full capabilities for creators, editors, and podcasts.',
      priceDisplay: isIndia ? '₹89' : '$7',
      periodNote: '/ month',
      isCurrent: false,
      isPopular: true,
      cta: 'Upgrade Workspace',
      features: [
        { text: '600 minutes / month', available: true },
        { text: 'Groq Turbo (Fast)', available: true },
        { text: 'TXT / SRT / VTT Export', available: true },
        { text: 'Search Transcript', available: true },
        { text: 'Priority Processing Queue', available: true },
        { text: 'Future Premium Features', available: true },
      ],
    },
    pro_yearly: {
      id: 'pro_yearly',
      name: 'Pro Annual',
      badge: '10% off',
      description: 'Best value with annual savings & priority support.',
      priceDisplay: isIndia ? '₹950' : '$75',
      periodNote: `/ year (≈ ${isIndia ? '₹79' : '$6.25'}/mo)`,
      isCurrent: false,
      isPopular: true,
      cta: 'Get Pro Annual',
      features: [
        { text: 'Everything in Pro Monthly', available: true },
        { text: '600 Minutes Every Month', available: true },
        { text: 'Annual Savings (10% Off)', available: true },
        { text: 'Priority Email Support', available: true },
        { text: 'Early Access to New Features', available: true },
      ],
    },
    payg: {
      features: [
        { text: 'Groq Turbo High-Speed Processing', available: true },
        { text: 'No Subscription / Pay only what you need', available: true },
        { text: 'Credits valid for 6 months', available: true },
        { text: 'Unused credits expire after 6 months', available: true },
      ],
    },
  };

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-hidden bg-canvas font-sans text-ink antialiased selection:bg-cta selection:text-cta-text flex flex-col justify-between">
      
      {/* Precision Ambient Focus Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[500px] bg-gradient-to-b from-blue-600/10 via-indigo-900/5 to-transparent blur-[140px]" />

     <LandingNavbar />

      <main className="mx-auto max-w-[1080px] w-full px-6 pb-24 pt-10">
        
        {/* Header Block */}
        <header className="mx-auto max-w-[680px] text-center select-none">
          <motion.p
            {...enter(0)}
            className="inline-flex items-center gap-2 rounded-full bg-ink/[0.05] border border-line px-3.5 py-1.5 text-[12px] font-mono text-ink-muted"
          >
            <span>Predictable pricing</span>
            <span className="text-ink-subtle" aria-hidden="true">•</span>
            <span className="text-emerald-500 font-medium">Cancel anytime</span>
            <span className="text-ink-subtle" aria-hidden="true">•</span>
            <span className="text-blue-500 font-semibold">{isIndia ? 'INR ₹' : 'USD $'}</span>
          </motion.p>

          <motion.h1
            {...enter(0.05)}
            className="mt-6 text-[38px] font-semibold leading-[1.05] tracking-[-0.04em] text-ink sm:text-[56px]"
          >
            Simple, transparent pricing for audio intelligence.
          </motion.h1>

          <motion.p {...enter(0.1)} className="mt-4 text-[16px] sm:text-[18px] leading-[1.6] text-ink-muted max-w-[540px] mx-auto">
            Generate high-accuracy transcripts and export ready-to-use subtitles for your video editing workflow.
          </motion.p>
        </header>

        {/* Monthly / Annual Toggle Switch */}
        <motion.div {...enter(0.15)} className="mt-10 flex justify-center">
          <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} savePercent={10} />
        </motion.div>

        {/* ========================================================================= */}
        {/* 3-COLUMN CARDS GRID (EXACT SCREENSHOT LAYOUT & BUTTON PLACEMENT)           */}
        {/* ========================================================================= */}
        <motion.div {...enter(0.2)} className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3 items-stretch text-left">
          
          {/* CARD 1: STARTER / FREE */}
          <section className="flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-surface border border-line shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[19px] font-semibold tracking-tight text-ink">Starter</h3>
                {user && (
                  <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-medium text-success">
                    Active
                  </span>
                )}
              </div>
              <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                Essential audio extraction for individuals and tests.
              </p>

              {/* Price Inline */}
              <div className="mt-6 flex items-baseline">
                <span className="text-[44px] sm:text-[48px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                  {plans.free.priceDisplay}
                </span>
                <span className="ml-2 text-[14px] text-ink-muted font-normal">forever free</span>
              </div>

              {/* CTA Button directly below price */}
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => handlePlanSelect(plans.free)}
                  className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.07] text-[14px] font-medium text-ink hover:bg-ink/[0.12] transition-all cursor-pointer"
                >
                  <span>{plans.free.cta}</span>
                  <ArrowRight size={14} weight="bold" />
                </button>
              </div>

              <div className="w-full border-t border-line my-7" />

              {/* Features List at bottom */}
              <ul className="space-y-3.5">
                {plans.free.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[14px] leading-snug">
                    {feature.available ? (
                      <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-emerald-500" />
                    ) : (
                      <X size={16} weight="bold" className="mt-0.5 shrink-0 text-zinc-400" />
                    )}
                    <span className={feature.available ? 'text-ink-soft' : 'text-ink-subtle/60'}>
                      {feature.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* CARD 2: PRO (FLIPS MONTHLY & ANNUAL WITH SOFT TINT HIGHLIGHT) */}
          <section className="relative flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-ink/[0.045] border-2 border-zinc-950 dark:border-white shadow-xl">
            <AnimatePresence mode="wait">
              {!isAnnual ? (
                /* PRO MONTHLY */
                <motion.div
                  key="pub-monthly"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col justify-between h-full"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[19px] font-semibold tracking-tight text-ink">Pro Studio</h3>
                      <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
                        Most popular
                      </span>
                    </div>

                    <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                      Full capabilities for creators, editors, and podcasts.
                    </p>

                    <div className="mt-6 flex items-baseline">
                      <span className="text-[44px] sm:text-[48px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                        {plans.pro_monthly.priceDisplay}
                      </span>
                      <span className="ml-2 text-[14px] text-ink-muted font-normal">/ month</span>
                    </div>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => handlePlanSelect(plans.pro_monthly)}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cta text-cta-text hover:opacity-90 text-[14px] font-medium transition-all cursor-pointer shadow-md active:scale-[0.98]"
                      >
                        <Sparkle size={15} weight="fill" />
                        <span>Upgrade Workspace</span>
                        <ArrowRight size={14} weight="bold" />
                      </button>
                    </div>

                    <div className="w-full border-t border-line my-7" />

                    <ul className="space-y-3.5">
                      {plans.pro_monthly.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft">
                          <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-emerald-500" />
                          <span>{feature.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ) : (
                /* PRO ANNUAL (10% OFF) */
                <motion.div
                  key="pub-annual"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-col justify-between h-full"
                >
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="px-3.5 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-cta text-cta-text shadow-md font-mono">
                      ⭐ 10% Off Annual
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mt-1">
                      <h3 className="text-[19px] font-semibold tracking-tight text-ink">Pro Annual</h3>
                      <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
                        Save 10%
                      </span>
                    </div>

                    <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                      Best value with annual savings &amp; priority support.
                    </p>

                    <div className="mt-6 flex items-baseline">
                      <span className="text-[44px] sm:text-[48px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                        {plans.pro_yearly.priceDisplay}
                      </span>
                      <span className="ml-2 text-[14px] text-ink-muted font-normal">{plans.pro_yearly.periodNote}</span>
                    </div>

                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => handlePlanSelect(plans.pro_yearly)}
                        className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cta text-cta-text hover:opacity-90 text-[14px] font-medium transition-all cursor-pointer shadow-md active:scale-[0.98]"
                      >
                        <Sparkle size={15} weight="fill" />
                        <span>Get Pro Annual</span>
                        <ArrowRight size={14} weight="bold" />
                      </button>
                    </div>

                    <div className="w-full border-t border-line my-7" />

                    <ul className="space-y-3.5">
                      {plans.pro_yearly.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft">
                          <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-emerald-500" />
                          <span>{feature.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* CARD 3: PAY AS YOU GO (WITH COMPACT SLIDER) */}
          <section className="flex flex-col justify-between rounded-3xl p-7 sm:p-8 bg-surface border border-line shadow-sm select-none">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-[19px] font-semibold tracking-tight text-ink">Pay As You Go</h3>
                <span className="rounded-full bg-ink/[0.08] px-2.5 py-0.5 text-[11px] font-medium text-ink font-mono">
                  No subscription
                </span>
              </div>

              <p className="mt-2 min-h-[40px] text-[13px] leading-relaxed text-ink-muted">
                {isIndia ? '₹15 per hour' : '$1 per hour'} · Pay only for what you transcribe.
              </p>

              <div className="mt-6 flex items-baseline">
                <span className="text-[44px] sm:text-[48px] font-bold tracking-[-0.04em] text-ink tabular-nums leading-none">
                  {symbol}{paygTotal}
                </span>
                <span className="ml-2 text-[14px] text-ink-muted font-normal">
                  / {paygHours}h ({paygTotalMinutes}m)
                </span>
              </div>

              {/* Range Slider */}
              <div className="mt-4 space-y-2">
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={paygHours}
                  onChange={(e) => setPaygHours(Number(e.target.value))}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-ink/[0.1] accent-zinc-950 dark:accent-white"
                />
                <div className="flex justify-between gap-1">
                  {[1, 5, 10, 20, 50].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setPaygHours(h)}
                      className={`flex-1 py-0.5 rounded text-[11px] font-mono transition-all cursor-pointer ${
                        paygHours === h 
                          ? 'bg-cta text-cta-text font-bold' 
                          : 'bg-ink/[0.04] text-ink-muted hover:text-ink'
                      }`}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>

              {/* CTA Button */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => handlePlanSelect({ id: 'payg', hours: paygHours })}
                  className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.07] text-[14px] font-medium text-ink hover:bg-ink/[0.12] transition-all cursor-pointer"
                >
                  <span>Get {paygHours} Hours</span>
                  <ArrowRight size={14} weight="bold" />
                </button>
              </div>

              <div className="w-full border-t border-line my-7" />

              <ul className="space-y-3.5">
                {plans.payg.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft">
                    <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-emerald-500" />
                    <span>{feature.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

        </motion.div>

        {/* Security Assurance */}
        <div className="mt-16 flex flex-col items-center justify-center gap-4 text-[13px] text-ink-subtle sm:flex-row sm:gap-8 select-none">
          <p className="flex items-center gap-2">
            <ShieldCheck size={16} weight="regular" />
            Payments are encrypted via {isIndia ? 'Razorpay' : 'Dodo Payments'}.
          </p>
          <p className="flex items-center gap-2">
            <CreditCard size={16} weight="regular" />
            Cancel or switch your plan anytime.
          </p>
        </div>

        {/* FAQs */}
        <div id="faq" className="mx-auto mt-24 max-w-[760px] scroll-mt-24">
          <PricingFaq />
        </div>

      </main>

      {/* Editorial Clean Footer */}
      <footer className="border-t border-line py-8 px-6 text-[13px] text-ink-muted">
        <div className="mx-auto flex max-w-[1080px] flex-col items-center justify-between gap-4 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Audio Intel Platform. All rights reserved.</p>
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