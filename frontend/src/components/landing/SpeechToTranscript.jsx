import { motion, useReducedMotion } from 'framer-motion';
import { Microphone, Sparkle } from '@phosphor-icons/react';

import Reveal from './Reveal';

const BARS = [35, 80, 50, 95, 60, 40, 85, 55, 100, 45, 75, 60];

function SpeechNode() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="flex h-full flex-col items-center rounded-3xl bg-surface p-7 shadow-card">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/[0.06] text-ink">
        <Microphone size={22} weight="duotone" aria-hidden="true" />
      </span>
      <div className="mt-7 flex h-16 items-center gap-[5px]" aria-hidden="true">
        {BARS.map((h, i) => (
          <motion.span
            key={i}
            className="h-full w-[3px] rounded-full bg-ink/60"
            style={{ originY: 0.5 }}
            animate={reduceMotion ? { scaleY: h / 100 } : { scaleY: [h / 100, 0.15, h / 100] }}
            transition={reduceMotion ? { duration: 0 } : { duration: 1.2, repeat: Infinity, delay: i * 0.08, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </div>
  );
}

function AiNode() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative grid h-32 w-32 place-items-center" aria-hidden="true">
      {!reduceMotion && (
        <>
          <motion.span
            className="absolute inset-0 rounded-full bg-accent/15"
            animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
          />
          <motion.span
            className="absolute inset-3 rounded-full"
            style={{ background: 'conic-gradient(from 0deg, rgb(var(--accent) / 0.5), transparent 60%)' }}
            animate={{ rotate: 360 }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          />
        </>
      )}
      <span className="relative grid h-20 w-20 place-items-center rounded-full bg-surface text-accent shadow-pop">
        <Sparkle size={30} weight="fill" />
      </span>
    </div>
  );
}

function TranscriptNode() {
  const reduceMotion = useReducedMotion();
  const lines = [
    { time: '00:00', width: '92%' },
    { time: '00:04', width: '78%' },
    { time: '00:09', width: '86%' },
    { time: '00:13', width: '60%' },
  ];
  return (
    <div className="flex h-full flex-col justify-center rounded-3xl bg-surface p-7 shadow-card">
      <div className="space-y-4" aria-hidden="true">
        {lines.map((line, i) => (
          <div key={line.time} className="flex items-center gap-3">
            <span className="w-10 shrink-0 text-[11px] tabular-nums text-ink-faint">{line.time}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
              <motion.div
                className="h-full rounded-full bg-ink/40"
                initial={{ width: reduceMotion ? line.width : '0%' }}
                animate={reduceMotion ? { width: line.width } : { width: ['0%', line.width, line.width, '0%'] }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 5, repeat: Infinity, delay: i * 0.55, times: [0, 0.35, 0.85, 1], ease: 'easeInOut' }
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// A dotted connector with a light that travels along it
function Connector() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative mx-auto h-12 w-px lg:h-px lg:w-full lg:flex-1" aria-hidden="true">
      <div className="absolute inset-0 border-l border-dashed border-ink/25 lg:border-l-0 lg:border-t" />
      {!reduceMotion && (
        <>
          <motion.span
            className="absolute left-1/2 top-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent lg:hidden"
            animate={{ y: [0, 44], opacity: [0, 1, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            className="absolute top-1/2 hidden h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-accent lg:block"
            animate={{ left: ['0%', '100%'], opacity: [0, 1, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}
    </div>
  );
}

export default function SpeechToTranscript() {
  return (
    <section aria-labelledby="speech-title" className="mx-auto max-w-[1080px] px-6 py-24 font-sans">
      <Reveal className="mx-auto max-w-[640px] text-center">
        <p className="text-[13px] font-medium text-ink-subtle">Speech &rarr; AI &rarr; Transcript</p>
        <h2
          id="speech-title"
          className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]"
        >
          From spoken words to searchable text.
        </h2>
      </Reveal>

      <Reveal delay={0.08}>
        <div className="mt-16 flex flex-col items-stretch lg:flex-row lg:items-center">
          <div className="lg:w-[280px] lg:shrink-0">
            <SpeechNode />
            <p className="mt-5 text-center text-[14px] leading-relaxed text-ink-muted">
              Audio or video from a link or a file.
            </p>
          </div>

          <Connector />

          <div className="flex flex-col items-center lg:shrink-0">
            <AiNode />
            <p className="mt-4 max-w-[200px] text-center text-[14px] leading-relaxed text-ink-muted">
              Whisper Large v3 listens and writes it down.
            </p>
          </div>

          <Connector />

          <div className="lg:w-[300px] lg:shrink-0">
            <TranscriptNode />
            <p className="mt-5 text-center text-[14px] leading-relaxed text-ink-muted">
              Timecoded lines you can search, play and export.
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
