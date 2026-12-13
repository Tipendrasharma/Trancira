import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';

const PROVIDERS = { razorpay: 'Razorpay', dodo: 'Dodo Payments' };
const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const titleCase = (value) => {
  const text = String(value || '').replace(/[_-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// Only the colour depends on the status. The text is always the value the server sent.
const statusTone = (status) => {
  const key = String(status || '').toLowerCase();
  if (key === 'active') return 'bg-success/10 text-success';
  if (['past_due', 'pending', 'halted', 'paused', 'trialing'].includes(key)) return 'bg-warning/10 text-warning';
  if (['cancelled', 'canceled', 'expired', 'failed', 'inactive'].includes(key)) return 'bg-danger/10 text-danger';
  return 'bg-ink/[0.07] text-ink-muted';
};

const minutes = (n) => (Math.round(n * 10) / 10).toLocaleString();

/**
 * subscription: { plan, status, billingCycle, provider, renewalDate }
 * credits:      { totalMinutes, usedMinutes, remainingMinutes }
 * Anything the server does not send is simply not shown.
 */
export default function PlanUsage({ subscription, credits }) {
  const reduceMotion = useReducedMotion();
  if (!subscription && !credits) return null;

  const total = Number(credits?.totalMinutes);
  const used = Number(credits?.usedMinutes);
  const hasMeter = Number.isFinite(total) && total > 0 && Number.isFinite(used);
  const percent = hasMeter ? Math.min(100, Math.round((used / total) * 100)) : 0;

  const remainingRaw = Number(credits?.remainingMinutes);
  const remaining = Number.isFinite(remainingRaw) ? remainingRaw : hasMeter ? Math.max(0, total - used) : null;

  const barColour = percent >= 90 ? 'bg-danger' : percent >= 70 ? 'bg-warning' : 'bg-ink/70';

  const renewal = subscription?.renewalDate ? new Date(subscription.renewalDate) : null;
  const renewalText = renewal && !Number.isNaN(renewal.getTime()) ? dateFormat.format(renewal) : null;
  const provider = subscription?.provider
    ? PROVIDERS[String(subscription.provider).toLowerCase()] || titleCase(subscription.provider)
    : null;

  const details = [
    subscription?.billingCycle && ['Billing', titleCase(subscription.billingCycle)],
    renewalText && ['Renewal date', renewalText],
    provider && ['Paid through', provider],
  ].filter(Boolean);

  return (
    <section aria-labelledby="plan-title" className="font-sans">
      <h2 id="plan-title" className="text-[20px] font-semibold tracking-[-0.025em] text-ink">
        Plan and usage
      </h2>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {subscription?.plan && (
          <p className="text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink">{titleCase(subscription.plan)}</p>
        )}
        {subscription?.status && (
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${statusTone(subscription.status)}`}>
            {titleCase(subscription.status)}
          </span>
        )}
      </div>

      {credits && (
        <div className="mt-7">
          {hasMeter ? (
            <>
              <div className="flex items-baseline justify-between gap-4 text-[14px]">
                <span className="text-ink-soft">Minutes used</span>
                <span className="tabular-nums text-ink-subtle">
                  <span className="font-medium text-ink">{minutes(used)}</span> of {minutes(total)}
                </span>
              </div>
              <div
                className="mt-2.5 h-2 overflow-hidden rounded-full bg-ink/[0.07]"
                role="progressbar"
                aria-label="Minutes used"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={Math.min(used, total)}
              >
                <motion.div
                  className={`h-full rounded-full ${barColour}`}
                  initial={reduceMotion ? false : { width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              {remaining !== null && (
                <p className="mt-2.5 text-[13px] tabular-nums text-ink-subtle">
                  {minutes(remaining)} {remaining === 1 ? 'minute' : 'minutes'} remaining
                </p>
              )}
            </>
          ) : (
            Number.isFinite(used) && (
              <p className="text-[14px] text-ink-muted">
                <span className="font-medium tabular-nums text-ink">{minutes(used)}</span> minutes used
              </p>
            )
          )}
        </div>
      )}

      {details.length > 0 && (
        <dl className="mt-7 space-y-3 text-[14px]">
          {details.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-subtle">{label}</dt>
              <dd className="text-ink-soft">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Link
        to="/dashboard/pricing"
        className="mt-7 inline-block rounded-md text-[13px] text-ink-muted underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
      >
        Manage plan
      </Link>
    </section>
  );
}