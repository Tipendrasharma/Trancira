import { Check, ArrowRight } from '@phosphor-icons/react';

export default function PricingCard({ plan, billingCycle, onSelect }) {
  const price = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
  const isPopular = plan.isPopular;

  return (
    <section
      aria-labelledby={`plan-${plan.id || plan.name}`}
      className={`flex flex-col justify-between rounded-2xl p-7 font-sans ${
        isPopular ? 'bg-ink/[0.045]' : ''
      }`}
    >
      <div>
        <div className="flex items-center gap-2.5">
          <h3 id={`plan-${plan.id || plan.name}`} className="text-[17px] font-semibold tracking-tight text-ink">
            {plan.name}
          </h3>
          {isPopular && (
            <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-medium text-cta-text">
              Most popular
            </span>
          )}
        </div>
        <p className="mt-2 min-h-[40px] text-[14px] leading-relaxed text-ink-muted">{plan.description}</p>

        <div className="mt-7 flex items-baseline gap-1.5">
          <span className="text-[44px] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
            ${price}
          </span>
          <span className="text-[13px] text-ink-subtle">{plan.period}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(plan)}
          className={`group mt-7 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
            isPopular
              ? 'bg-cta text-cta-text hover:bg-cta/85'
              : 'bg-ink/[0.07] text-ink hover:bg-ink/[0.12]'
          }`}
        >
          {plan.cta}
          <ArrowRight
            size={14}
            weight="bold"
            aria-hidden="true"
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </button>

        <ul className="mt-8 space-y-3.5">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-[14px] leading-snug text-ink-soft">
              <Check size={15} weight="bold" aria-hidden="true" className="mt-[3px] shrink-0 text-success" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}