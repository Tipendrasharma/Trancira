import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  EnvelopeSimple,
  Clock,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  ArrowUpRight,
  XLogo,
} from '@phosphor-icons/react';

import LandingNavbar from '../../components/landing/LandingNavbar';

const SUPPORT_EMAIL = 'tipendrasharma18@gmail.com';
const X_HANDLE = 'Sharmatipendra_';
const X_PROFILE_URL = `https://x.com/${X_HANDLE}`;
// Opens X's follow dialog directly, so the visitor follows in one click.
const X_FOLLOW_URL = `https://x.com/intent/follow?screen_name=${X_HANDLE}`;

const TOPICS = [
  'Enterprise & High-Volume Quota',
  'Custom Vocabulary & Acoustic Tuning',
  'Billing, Invoices & Subscriptions',
  'Developer API & Webhook Ingestion',
];

const MAX_MESSAGE = 600;
const EMPTY_FORM = { name: '', email: '', subject: TOPICS[0], message: '' };

// Shared surface for all text fields: filled, no border, focus handled by ring only.
const fieldBase =
  'w-full rounded-lg bg-ink/[0.045] px-3.5 text-[14px] text-ink placeholder:text-ink-faint outline-none transition-colors duration-150 hover:bg-ink/[0.07] focus:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-ink/25';

const textLink =
  'rounded-sm underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Enter your name.';
  if (!values.email.trim()) errors.email = 'Enter your work email.';
  else if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (!values.message.trim()) errors.message = 'Tell us a bit about your project.';
  return errors;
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
        <p id={`${id}-error`} className="text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

// standalone: true on the public /contact route (shows the site navbar).
// Inside the dashboard (/dashboard/contact) leave it off: the sidebar is already there.
export default function ContactPage({ standalone = false }) {
  const uid = useId();
  const reduceMotion = useReducedMotion();

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const ids = {
    name: `${uid}-name`,
    email: `${uid}-email`,
    message: `${uid}-message`,
  };

  const update = (key) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [key]: value }));
    // Clear a field's error as soon as the user edits it.
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validate(formData);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please fix the highlighted fields.');
      const firstKey = Object.keys(nextErrors)[0];
      document.getElementById(ids[firstKey])?.focus();
      return;
    }

    setIsSubmitting(true);
    // Replace with a real request (e.g. POST /api/contact) when the backend is ready.
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      toast.success('Message sent.');
    }, 700);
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
      {/* One quiet light source. No grid, no lines. */}
      <div
        aria-hidden="true"
        className="page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]"
      />

      {standalone && <LandingNavbar />}

      <main className={`mx-auto w-full max-w-[1080px] flex-1 px-6 pb-28 ${standalone ? 'pt-32' : 'pt-12'}`}>
        {/* Breadcrumb, same pattern as the Plans & subscription page */}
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

        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-20">
          {/* LEFT: message + plain-text details */}
          <motion.section {...enter(0.04)} className={`lg:sticky lg:col-span-5 lg:self-start ${standalone ? 'lg:top-28' : 'lg:top-12'}`}>
            <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[44px]">
              Get in touch with our team.
            </h1>
            <p className="mt-5 max-w-[440px] text-[16px] leading-[1.65] text-ink-muted">
              Questions about plans, billing, API access or custom requirements? Send us a message and we will reply
              by email.
            </p>

            <dl className="mt-12 space-y-8">
              {/* Email */}
              <div className="flex gap-4">
                <EnvelopeSimple size={20} weight="regular" className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Email</dt>
                  <dd className="mt-1">
                    <a href={`mailto:${SUPPORT_EMAIL}`} className={`text-[14px] text-ink-muted ${textLink}`}>
                      {SUPPORT_EMAIL}
                    </a>
                  </dd>
                </div>
              </div>

              {/* Follow on X */}
              <div className="flex gap-4">
                <XLogo size={20} weight="regular" className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Follow us on X</dt>
                  <dd className="mt-1">
                    <p className="max-w-[360px] text-[14px] leading-relaxed text-ink-muted">
                      Product updates, new features and announcements.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <a
                        href={X_FOLLOW_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
                      >
                        Follow @{X_HANDLE}
                        <ArrowUpRight
                          size={13}
                          weight="bold"
                          aria-hidden="true"
                          className="transition-transform duration-150 group-hover:-translate-y-px group-hover:translate-x-px"
                        />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                      <a
                        href={X_PROFILE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`text-[13px] text-ink-subtle ${textLink}`}
                      >
                        View profile
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </div>
                  </dd>
                </div>
              </div>

              {/* Response times */}
              <div className="flex gap-4">
                <Clock size={20} weight="regular" className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Response times</dt>
                  <dd className="mt-1 text-[14px] leading-relaxed text-ink-muted">
                    Under 2 hours on Pro and Studio.
                    <br />
                    Under 24 hours on Starter and Community.
                  </dd>
                </div>
              </div>

              {/* Privacy */}
              <div className="flex gap-4">
                <ShieldCheck size={20} weight="regular" className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
                <div>
                  <dt className="text-[14px] font-medium text-ink">Private by default</dt>
                  <dd className="mt-1 max-w-[360px] text-[14px] leading-relaxed text-ink-muted">
                    Audio and transcripts are encrypted at rest and in transit. Temporary files are deleted when
                    transcription finishes.
                  </dd>
                </div>
              </div>
            </dl>
          </motion.section>

          {/* RIGHT: form, no container */}
          <motion.section {...enter(0.1)} className="lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              {isSubmitted ? (
                <motion.div
                  key="done"
                  role="status"
                  aria-live="polite"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="py-8"
                >
                  <CheckCircle size={36} weight="fill" className="text-success" aria-hidden="true" />
                  <h2 className="mt-6 text-[28px] font-semibold tracking-[-0.03em] text-ink">Message sent</h2>
                  <p className="mt-3 max-w-[440px] text-[15px] leading-relaxed text-ink-muted">
                    We will reply to <span className="text-ink">{formData.email}</span> shortly. Topic:{' '}
                    {formData.subject}.
                  </p>
                  <p className="mt-6 max-w-[440px] text-[14px] text-ink-subtle">
                    While you wait, follow{' '}
                    <a
                      href={X_FOLLOW_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-ink-soft ${textLink}`}
                    >
                      @{X_HANDLE} on X
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>{' '}
                    for updates.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setErrors({});
                      setFormData(EMPTY_FORM);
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
                  className="space-y-7"
                  aria-labelledby={`${uid}-form-title`}
                >
                  <div>
                    <h2 id={`${uid}-form-title`} className="text-[20px] font-semibold tracking-[-0.02em] text-ink">
                      Send us a message
                    </h2>
                    <p className="mt-1.5 text-[14px] text-ink-subtle">All fields are required.</p>
                  </div>

                  <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
                    <Field id={ids.name} label="Name" error={errors.name}>
                      <input
                        id={ids.name}
                        type="text"
                        name="name"
                        autoComplete="name"
                        value={formData.name}
                        onChange={update('name')}
                        placeholder="Alex Morgan"
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                        className={`${fieldBase} h-11 ${errors.name ? 'ring-1 ring-danger/60' : ''}`}
                      />
                    </Field>

                    <Field id={ids.email} label="Work email" error={errors.email}>
                      <input
                        id={ids.email}
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        value={formData.email}
                        onChange={update('email')}
                        placeholder="alex@company.com"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? `${ids.email}-error` : undefined}
                        className={`${fieldBase} h-11 ${errors.email ? 'ring-1 ring-danger/60' : ''}`}
                      />
                    </Field>
                  </div>

                  <fieldset className="space-y-2.5">
                    <legend className="text-[13px] font-medium text-ink-soft">Topic</legend>
                    <div className="flex flex-wrap gap-2" role="radiogroup">
                      {TOPICS.map((topic) => {
                        const active = formData.subject === topic;
                        return (
                          <button
                            key={topic}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setFormData((prev) => ({ ...prev, subject: topic }))}
                            className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 ${
                              active
                                ? 'bg-cta font-medium text-cta-text'
                                : 'bg-ink/[0.045] text-ink-muted hover:bg-ink/[0.08] hover:text-ink'
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <Field
                    id={ids.message}
                    label="Project details"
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
                      rows={6}
                      maxLength={MAX_MESSAGE}
                      value={formData.message}
                      onChange={update('message')}
                      placeholder="Audio volume, export formats, team setup, anything that helps us answer faster."
                      aria-invalid={!!errors.message}
                      aria-describedby={errors.message ? `${ids.message}-error` : undefined}
                      className={`${fieldBase} resize-none py-3 leading-relaxed ${
                        errors.message ? 'ring-1 ring-danger/60' : ''
                      }`}
                    />
                  </Field>

                  <div className="flex flex-col-reverse items-start gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[12px] text-ink-faint">We only use your details to reply to this message.</p>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting}
                      className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-cta px-6 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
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
          </motion.section>
        </div>
      </main>

      <footer className="px-6 py-8 text-[12px] text-ink-faint">
        <div className="mx-auto flex w-full max-w-[1080px] flex-col items-center justify-between gap-3 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Audio Intel Studio</p>
          <a
            href={X_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-sm transition-colors hover:text-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
          >
            <XLogo size={13} weight="fill" aria-hidden="true" />
            @{X_HANDLE}
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </footer>
    </div>
  );
}