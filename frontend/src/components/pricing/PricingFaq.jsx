// File: src/components/pricing/PricingFaq.jsx

import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CaretDown } from '@phosphor-icons/react';

const FAQS = [
  {
    q: 'What is the difference between Free and Pro plans?',
    a: 'The Free tier gives you Local Whisper forever with 100MB uploads and 10 minutes of free Groq Turbo. Pro tiers give you 600 minutes every month on Groq Turbo, priority queue processing, and up to 500MB uploads.',
  },
  {
    q: 'How does Pay As You Go work?',
    a: 'Pay As You Go is a one-time purchase with no recurring subscription. You pay ₹15 per hour (India) or $1 per hour (International). Your credits remain valid for 6 months and can be used anytime.',
  },
  {
    q: 'Which payment methods do you accept?',
    a: 'For India, we accept UPI, Debit/Credit Cards, and Netbanking via Razorpay. For International users, we accept all global credit cards via Dodo Payments.',
  },
  {
    q: 'Which export formats are supported?',
    a: 'Every transcript can be downloaded as frame-accurate .SRT subtitles for Premiere or CapCut, .VTT for web players, and clean .TXT documents.',
  },
  {
    q: 'How does YouTube transcription work?',
    a: 'Simply paste any public YouTube, Instagram, or Facebook link. The audio is extracted directly on our servers without you having to download the video first.',
  },
];

export default function PricingFaq() {
  const baseId = useId();
  const reduceMotion = useReducedMotion();
  const [openIdx, setOpenIdx] = useState(null);

  return (
    <section aria-labelledby={`${baseId}-title`} className="max-w-[760px] font-sans text-left">
      <h2 id={`${baseId}-title`} className="text-[26px] font-semibold tracking-[-0.03em] text-ink">
        Frequently asked questions
      </h2>
      <p className="mt-2 text-[14px] text-ink-muted">Everything about plans, limits, and billing.</p>

      <ul className="mt-8 space-y-1">
        {FAQS.map((faq, idx) => {
          const open = openIdx === idx;
          const buttonId = `${baseId}-q-${idx}`;
          const panelId = `${baseId}-a-${idx}`;

          return (
            <li key={faq.q}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-6 rounded-xl px-4 py-4 text-left transition-colors duration-150 hover:bg-ink/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 cursor-pointer"
              >
                <span className="text-[15px] font-medium text-ink">{faq.q}</span>
                <CaretDown
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                  className={`shrink-0 text-ink-subtle transition-transform duration-200 ${open ? 'rotate-180 text-ink' : ''}`}
                />
              </button>

              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-[620px] px-4 pb-5 text-[14px] leading-relaxed text-ink-muted">{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </section>
  );
}