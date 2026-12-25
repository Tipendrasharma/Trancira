import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  EnvelopeSimple,
  Clock,
  CheckCircle,
  ArrowRight,
  ArrowUpRight,
  XLogo,
  Receipt,
  ShieldCheck,
  Tag,
} from '@phosphor-icons/react';

import LandingNavbar from '../../components/landing/LandingNavbar';
import SiteFooter from '../../components/landing/SiteFooter';
import { useAuth } from '../../contexts/AuthContext';
import { contactService } from '../../services/contact.service';

// Set VITE_SUPPORT_EMAIL in .env. This must be a mailbox you actually read.
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'support@trancira.com';
const RESPONSE_TIME = 'one to two business days'; // only promise what you will keep
const X_HANDLE = 'Sharmatipendra_';
const X_PROFILE_URL = `https://x.com/${X_HANDLE}`;

const MIN_MESSAGE = 10;
const MAX_MESSAGE = 2000;
const EMPTY_FORM = { name: '', email: '', message: '', website: '' }; // website = honeypot

// Real pages in this app, so people can often self-serve before writing.
const QUICK_LINKS = [
  { icon: Receipt, label: 'Billing, refunds and cancellation', to: '/terms#refunds' },
  { icon: ShieldCheck, label: 'Your data, privacy and deletion', to: '/privacy#rights' },
  { icon: Tag, label: 'Plans and pricing', to: '/pricing' },
];

const fieldBase =
  'w-full rounded-xl bg-canvas px-4 text-[15px] text-ink placeholder:text-ink-faint outline-none ring-1 ring-ink/10 transition-shadow duration-150 hover:ring-ink/20 focus:ring-2 focus:ring-ink/40';

const textLink =
  'rounded-sm underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

function validateField(key, value) {
  const v = value.trim();
  if (key === 'name') return v.length < 2 ? 'Enter your name.' : '';
  if (key === 'email') {
    if (!v) return 'Enter your email address.';
    return /^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter a valid email address.';
  }
  if (key === 'message') {
    if (!v) return 'Tell us how we can help.';
    return v.length < MIN_MESSAGE ? `Please write at least ${MIN_MESSAGE} characters.` : '';
  }
  return '';
}

function Field({ id, label, error, counter, children }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-soft">
          {label}
        </label>
        {counter}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[12.5px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// standalone: true on the public /contact route (site navbar + footer).
// Inside the dashboard (/dashboard/contact) leave it off: the sidebar is already there.
export default function ContactPage({ standalone = false }) {
  const uid = useId();
  const reduceMotion = useReducedMotion();
  const { user } = useAuth();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(null); // { reference, email } after success

  const ids = { name: `${uid}-name`, email: `${uid}-email`, message: `${uid}-message` };

  // Signed-in users do not retype name and email
  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      ...prev,
      name: prev.name || user.fullName || '',
      email: prev.email || user.email || '',
    }));
  }, [user]);

  const update = (key) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const onBlur = (key) => () => {
    setErrors((prev) => ({ ...prev, [key]: validateField(key, formData[key]) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      message: validateField('message', formData.message),
    };
    setErrors(nextErrors);

    const firstBad = Object.keys(nextErrors).find((k) => nextErrors[k]);
    if (firstBad) {
      document.getElementById(ids[firstBad])?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await contactService.send({
        name: formData.name.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        website: formData.website,
      });
      setSent({ reference: res.reference, email: formData.email.trim() });
    } catch (err) {
      const status = err?.response?.status;
      toast.error(
        status === 429
          ? 'You have sent several messages recently. Please try again in a while.'
          : err?.response?.data?.message || `We couldn’t send your message. Please email ${SUPPORT_EMAIL} instead.`
      );
    } finally {
      setIsSubmitting(false);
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

  return (
    <div className="relative isolate flex min-h-screen w-full flex-col overflow-x-hidden bg-canvas font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      <div aria-hidden="true" className="page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]" />

      {standalone && <LandingNavbar />}

      <main className={`mx-auto w-full max-w-[1080px] flex-1 px-6 pb-28 ${standalone ? 'pt-32' : 'pt-12'}`}>
        <motion.nav
          {...enter(0)}
          aria-label="Breadcrumb"
          className="mb-12 flex items-center gap-2 text-[13px] text-ink-subtle select-none"
        >
          {standalone ? (
            <Link
              to="/"
              className="rounded-sm transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              Home
            </Link>
          ) : (
            <span>Studio</span>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink-soft">
            Contact us
          </span>
        </motion.nav>

        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
          {/* LEFT */}
          <motion.section
            {...enter(0.04)}
            className={`lg:sticky lg:col-span-5 lg:self-start ${standalone ? 'lg:top-28' : 'lg:top-12'}`}
          >
            <h1 className="text-[36px] font-semibold leading-[1.06] tracking-[-0.04em] text-ink sm:text-[48px]">
              Talk to our team.
            </h1>
            <p className="mt-5 max-w-[420px] text-[16px] leading-[1.65] text-ink-muted">
              Questions about your account, billing or a transcript? Send us a message and we will reply by email.
            </p>

            <dl className="mt-10 space-y-7">
              <div className="flex gap-4">
                <EnvelopeSimple size={20} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Email</dt>
                  <dd className="mt-1">
                    <a href={`mailto:${SUPPORT_EMAIL}`} className={`text-[14px] text-ink-muted ${textLink}`}>
                      {SUPPORT_EMAIL}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex gap-4">
                <Clock size={20} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Response time</dt>
                  <dd className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                    We usually reply within {RESPONSE_TIME}.
                  </dd>
                </div>
              </div>

              <div className="flex gap-4">
                <XLogo size={20} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Product updates</dt>
                  <dd className="mt-1">
                    <a
                      href={X_PROFILE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1 text-[14px] text-ink-muted ${textLink}`}
                    >
                      @{X_HANDLE} on X
                      <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </dd>
                </div>
              </div>
            </dl>

            {/* Self-serve answers */}
            <div className="mt-12 border-t border-ink/10 pt-8">
              <h2 className="text-[13px] font-medium text-ink">Looking for a quick answer?</h2>
              <ul className="mt-3 -mx-3">
                {QUICK_LINKS.map(({ icon: Icon, label, to }) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-ink-muted transition-colors hover:bg-ink/[0.045] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
                    >
                      <Icon size={17} className="shrink-0 text-ink-subtle" aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                      <ArrowRight
                        size={14}
                        weight="bold"
                        aria-hidden="true"
                        className="opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </motion.section>

          {/* RIGHT */}
          <motion.section {...enter(0.1)} className="lg:col-span-7">
            <div className="rounded-3xl bg-ink/[0.03] p-6 ring-1 ring-ink/[0.06] sm:p-9">
              <AnimatePresence mode="wait" initial={false}>
                {sent ? (
                  <motion.div
                    key="done"
                    role="status"
                    aria-live="polite"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="py-6"
                  >
                    <CheckCircle size={40} weight="fill" className="text-success" aria-hidden="true" />
                    <h2 className="mt-6 text-[28px] font-semibold tracking-[-0.03em] text-ink">Message sent</h2>
                    <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-ink-muted">
                      Thanks for writing in. We will reply to <span className="text-ink">{sent.email}</span>, usually
                      within {RESPONSE_TIME}.
                    </p>
                    <p className="mt-5 text-[13px] text-ink-subtle">
                      Reference <span className="font-medium tabular-nums text-ink-soft">#{sent.reference}</span>. Quote
                      it if you follow up.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSent(null);
                        setErrors({});
                        setFormData({
                          ...EMPTY_FORM,
                          name: user?.fullName || '',
                          email: user?.email || '',
                        });
                      }}
                      className={`mt-8 text-[14px] font-medium text-ink-soft ${textLink}`}
                    >
                      Send another message
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    noValidate
                    onSubmit={handleSubmit}
                    initial={false}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-6"
                    aria-labelledby={`${uid}-form-title`}
                  >
                    <div>
                      <h2 id={`${uid}-form-title`} className="text-[22px] font-semibold tracking-[-0.02em] text-ink">
                        Send us a message
                      </h2>
                      <p className="mt-1.5 text-[14px] text-ink-subtle">We read every message.</p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <Field id={ids.name} label="Name" error={errors.name}>
                        <input
                          id={ids.name}
                          type="text"
                          name="name"
                          autoComplete="name"
                          value={formData.name}
                          onChange={update('name')}
                          onBlur={onBlur('name')}
                          placeholder="Your full name"
                          aria-invalid={!!errors.name}
                          aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                          className={`${fieldBase} h-12 ${errors.name ? 'ring-danger/60' : ''}`}
                        />
                      </Field>

                      <Field id={ids.email} label="Email" error={errors.email}>
                        <input
                          id={ids.email}
                          type="email"
                          name="email"
                          autoComplete="email"
                          inputMode="email"
                          value={formData.email}
                          onChange={update('email')}
                          onBlur={onBlur('email')}
                          placeholder="you@example.com"
                          aria-invalid={!!errors.email}
                          aria-describedby={errors.email ? `${ids.email}-error` : undefined}
                          className={`${fieldBase} h-12 ${errors.email ? 'ring-danger/60' : ''}`}
                        />
                      </Field>
                    </div>

                    {/* Honeypot: hidden from people, bots fill it */}
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      value={formData.website}
                      onChange={update('website')}
                      className="absolute -left-[9999px] h-0 w-0 opacity-0"
                    />

                    <Field
                      id={ids.message}
                      label="How can we help?"
                      error={errors.message}
                      counter={
                        <span
                          className={`text-[12px] tabular-nums ${
                            formData.message.length > MAX_MESSAGE * 0.9 ? 'text-warning' : 'text-ink-faint'
                          }`}
                          aria-hidden="true"
                        >
                          {formData.message.length}/{MAX_MESSAGE}
                        </span>
                      }
                    >
                      <textarea
                        id={ids.message}
                        name="message"
                        rows={7}
                        maxLength={MAX_MESSAGE}
                        value={formData.message}
                        onChange={update('message')}
                        onBlur={onBlur('message')}
                        onKeyDown={(e) => {
                          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSubmit(e);
                        }}
                        placeholder="Describe your question or issue. Include the video link or transcript title if it’s about a specific transcript."
                        aria-invalid={!!errors.message}
                        aria-describedby={errors.message ? `${ids.message}-error` : undefined}
                        className={`${fieldBase} resize-none py-3.5 leading-relaxed ${
                          errors.message ? 'ring-danger/60' : ''
                        }`}
                      />
                    </Field>

                    <div className="flex flex-col-reverse items-start gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                      <p className="max-w-[300px] text-[12.5px] leading-relaxed text-ink-faint">
                        We only use your details to reply. See our{' '}
                        <Link to="/privacy" className={`text-ink-subtle ${textLink}`}>
                          Privacy Policy
                        </Link>
                        .
                      </p>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-cta px-7 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                      >
                        {isSubmitting ? (
                          <>
                            <span
                              className="h-3.5 w-3.5 rounded-full border-2 border-cta-text/30 border-t-cta-text motion-safe:animate-spin"
                              aria-hidden="true"
                            />
                            Sending
                          </>
                        ) : (
                          <>
                            Send message
                            <ArrowRight
                              size={15}
                              weight="bold"
                              className="transition-transform duration-150 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.section>
        </div>
      </main>

      {standalone && <SiteFooter user={user} />}
    </div>
  );
}