import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CaretDown } from '@phosphor-icons/react';

const FAQS = [
  {
    q: 'How accurate is the transcription engine?',
    a: 'We use OpenAI Whisper models, which handle noisy audio, podcasts and a wide range of accents well. Accuracy depends on audio quality and language.',
  },
  {
    q: 'Which file formats can I upload?',
    a: 'Audio (MP3, WAV, M4A) and video (MP4, MOV, WEBM) files up to 500 MB each.',
  },
  {
    q: 'Can I export subtitles for Premiere or Final Cut?',
    a: 'Yes. Every transcript can be downloaded as .SRT or .VTT with start and end timecodes, or as plain .TXT.',
  },
  {
    q: 'How does YouTube transcription work?',
    a: 'Paste a public YouTube link. The audio is fetched on our servers, so you do not need to download the video first.',
  },
];

export default function PricingFaq() {
  const baseId = useId();
  const reduceMotion = useReducedMotion();
  const [openIdx, setOpenIdx] = useState(null);

  return (
    <section aria-labelledby={`${baseId}-title`} className="max-w-[760px] font-sans">
      <h2 id={`${baseId}-title`} className="text-[26px] font-semibold tracking-[-0.03em] text-ink">
        Frequently asked questions
      </h2>
      <p className="mt-2 text-[14px] text-ink-muted">Everything about limits, formats and exports.</p>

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
                className="flex w-full items-center justify-between gap-6 rounded-xl px-4 py-4 text-left transition-colors duration-150 hover:bg-ink/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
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