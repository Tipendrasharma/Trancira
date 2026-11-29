import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Check, ArrowRight, ShieldCheck, CreditCard } from '@phosphor-icons/react';
import BillingToggle from '../../components/pricing/BillingToggle';
import PricingFaq from '../../components/pricing/PricingFaq';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Your current tier for personal transcriptions.',
    monthlyPrice: 0,
    annualPrice: 0,
    isCurrent: true,
    isPopular: false,
    features: [
      'Up to 30 mins audio/video per month',
      'Direct YouTube, Instagram & FB links',
      'Frame-accurate timecode segments',
      'Clean .TXT, .SRT, .VTT exports',
      'Whisper AI speech recognition',
    ],
  },
  {
    id: 'pro',
    name: 'Pro Studio',
    description: 'Full capabilities for creators, editors, and podcasts.',
    monthlyPrice: 29,
    annualPrice: 22,
    isCurrent: false,
    isPopular: true,
    features: [
      'Unlimited audio & video transcriptions',
      'High-priority Whisper AI queue',
      'Large file uploads up to 500MB',
      'Multi-lingual speech auto-detection',
      'Fast keyword search inside transcripts',
      'Priority email developer support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Studio Scale',
    description: 'Dedicated infrastructure for high-volume video teams.',
    monthlyPrice: 89,
    annualPrice: 72,
    isCurrent: false,
    isPopular: false,
    features: [
      'Everything in Pro Studio',
      'Dedicated API processing throughput',
      'Custom domain & team workspace access',
      'Custom vocabulary & acoustic fine-tuning',
      'Dedicated account manager',
    ],
  },
];

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function priceNote(plan, isAnnual) {
  if (plan.monthlyPrice === 0) return 'Free forever';
  if (isAnnual) return `per month, billed ${usd.format(plan.annualPrice * 12)} yearly`;
  return 'per month, billed monthly';
}

export default function DashboardPricing() {
  const reduceMotion = useReducedMotion();
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'annual'
  const isAnnual = billingCycle === 'annual';
  const visiblePlans = PLANS.map((plan) => ({
    plan,
    price: isAnnual ? plan.annualPrice : plan.monthlyPrice,
  }));

  const handleUpgrade = (plan) => {
    // Replace with real checkout (e.g. POST /api/billing/checkout -> redirect to payment page).
    toast(`Checkout for ${plan.name} is not connected yet.`);
  };

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-12 font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      {/* Header */}
      <motion.header {...enter(0)} className="mb-10">
        <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-[13px] text-ink-subtle select-none">
          <span>Studio</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink-soft">
            Plans & subscription
          </span>
        </nav>
        <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">
          Workspace plans
        </h1>
        <p className="mt-3 max-w-[520px] text-[15px] leading-relaxed text-ink-muted">
          Manage your subscription tier, billing cycle, and processing quota.
        </p>
      </motion.header>

      {/* Monthly / Annual */}
      <motion.div {...enter(0.05)}>
        <BillingToggle billingCycle={billingCycle} onChange={setBillingCycle} />
      </motion.div>

      {/* Plans: columns, not cards. Only the recommended plan gets a quiet tint. */}
      <motion.div
        {...enter(0.1)}
        className="mb-20 mt-8 grid grid-cols-1 gap-x-4 gap-y-10 md:grid-cols-3"
      >
        {visiblePlans.map(({ plan, price }) => (
          <section
            key={plan.id}
            aria-labelledby={`plan-${plan.id}`}
            className={`flex flex-col rounded-2xl p-7 ${
              plan.isPopular ? 'bg-ink/[0.045]' : ''
            }`}
          >
            <div className="flex items-center gap-2.5">
              <h2 id={`plan-${plan.id}`} className="text-[17px] font-semibold tracking-tight text-ink">
                {plan.name}
              </h2>
              {plan.isPopular && (
                <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
                  Recommended
                </span>
              )}
              {plan.isCurrent && (
                <span className="flex items-center gap-1.5 text-[12px] text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                  Active
                </span>
              )}
            </div>

            <p className="mt-2 min-h-[40px] text-[14px] leading-relaxed text-ink-muted">{plan.description}</p>

            {/* Price */}
            <div className="mt-7">
              <div className="flex items-baseline gap-1">
                <motion.span
                  key={price}
                  initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-[44px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums"
                  aria-label={`${usd.format(price)} per month`}
                >
                  {usd.format(price)}
                </motion.span>
              </div>
              <p className="mt-2 text-[13px] text-ink-subtle">{priceNote(plan, isAnnual)}</p>
            </div>

            {/* Action */}
            <div className="mt-7">
              {plan.isCurrent ? (
                <p className="flex h-11 items-center text-[14px] font-medium text-ink-subtle select-none">
                  Your current plan
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => handleUpgrade(plan)}
                  className={`group inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
                    plan.isPopular
                      ? 'bg-cta text-cta-text hover:bg-cta/85'
                      : 'bg-ink/[0.07] text-ink hover:bg-ink/[0.12]'
                  }`}
                >
                  Upgrade to {plan.name}
                  <ArrowRight
                    size={14}
                    weight="bold"
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            {/* Features */}
            <ul className="mt-8 space-y-3.5">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft">
                  <Check size={15} weight="bold" className="mt-[3px] shrink-0 text-success" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </motion.div>

      {/* Reassurance: plain text, no container */}
      <div className="mb-20 flex flex-col items-start gap-3 text-[13px] text-ink-subtle sm:flex-row sm:items-center sm:gap-8">
        <p className="flex items-center gap-2">
          <ShieldCheck size={16} weight="regular" aria-hidden="true" />
          Payments are processed securely.
        </p>
        <p className="flex items-center gap-2">
          <CreditCard size={16} weight="regular" aria-hidden="true" />
          Change or cancel your plan anytime.
        </p>
      </div>

      {/* FAQ */}
      <PricingFaq />
    </div>
  );

}