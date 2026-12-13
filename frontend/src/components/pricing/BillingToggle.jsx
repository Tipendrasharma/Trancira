// File: src/components/pricing/BillingToggle.jsx

import { motion, useReducedMotion } from 'framer-motion';

const OPTIONS = [
  { id: 'monthly', label: 'Monthly', showSave: false },
  { id: 'annual', label: 'Annual', showSave: true },
];

export default function BillingToggle({ billingCycle, onChange, savePercent = 10 }) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="group"
      aria-label="Billing cycle"
      className="inline-flex items-center rounded-full bg-ink/[0.05] p-1 font-sans"
    >
      {OPTIONS.map((opt) => {
        const active = billingCycle === opt.id;

        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className="group relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 cursor-pointer"
          >
            {active && (
              <motion.span
                layoutId="billing-pill"
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-cta"
                transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}

            <span
              className={`relative transition-colors duration-150 ${
                active ? 'text-cta-text' : 'text-ink-muted group-hover:text-ink'
              }`}
            >
              {opt.label}
            </span>

            {opt.showSave && (
              <span
                className={`relative rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  active ? 'bg-cta-text/15 text-cta-text' : 'bg-success/10 text-success'
                }`}
              >
                Save {savePercent}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
