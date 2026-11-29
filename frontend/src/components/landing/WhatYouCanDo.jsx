import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ClockCounterClockwise,
  DownloadSimple,
  MagnifyingGlass,
  Microphone,
  PlayCircle,
  Translate,
} from '@phosphor-icons/react';

import Reveal from './Reveal';

// Steps through 0..length-1 on a timer. Reduced motion keeps it on one fixed step.
function useCycle(length, ms) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduceMotion) return undefined;
    const id = setInterval(() => setStep((s) => (s + 1) % length), ms);
    return () => clearInterval(id);
  }, [length, ms, reduceMotion]);

  return reduceMotion ? 1 : step;
}

const BAR_HEIGHTS = [30, 70, 45, 90, 55, 100, 40, 80, 60, 95, 35, 75, 50, 85];

// Small decorative visuals. They are illustrations, not real data.
function WaveVisual() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="flex h-14 items-center gap-[5px]" aria-hidden="true">
      {BAR_HEIGHTS.map((h, i) => (
        <motion.span
          key={i}
          className="h-full w-[3px] rounded-full bg-ink/60"
          style={{ originY: 0.5 }}
          animate={reduceMotion ? { scaleY: h / 100 } : { scaleY: [h / 100, 0.18, h / 100] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 1.1, repeat: Infinity, delay: i * 0.07, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

function ExportVisual() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {['TXT', 'SRT', 'VTT'].map((fmt) => (
        <span
          key={fmt}
          className="rounded-lg bg-ink/[0.06] px-3 py-1.5 text-[12px] font-medium tracking-wide text-ink-soft transition-transform duration-200 group-hover:-translate-y-0.5"
        >
          .{fmt}
        </span>
      ))}
    </div>
  );
}

function SearchVisual() {
  const active = useCycle(3, 1800);
  const rows = [78, 92, 64];
  return (
    <div className="space-y-2.5" aria-hidden="true">
      {rows.map((w, i) => (
        <div key={i} className="flex items-center gap-2">
          <span
            className={`h-2.5 rounded-full transition-colors duration-500 ${i === active ? 'bg-accent/40' : 'bg-ink/[0.1]'}`}
            style={{ width: `${w}%` }}
          />
        </div>
      ))}
    </div>
  );
}

function LanguageVisual() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      {['हिंदी', 'English', 'Auto-detect'].map((label) => (
        <span
          key={label}
          className="rounded-lg bg-ink/[0.06] px-3 py-1.5 text-[13px] text-ink-soft transition-transform duration-200 group-hover:-translate-y-0.5"
        >
          {label}
        </span>
      ))}
    </div>
  );
}

function FollowVisual() {
  const active = useCycle(3, 1600);
  return (
    <div className="space-y-1.5" aria-hidden="true">
      {['00:00', '00:04', '00:09'].map((time, i) => (
        <div
          key={time}
          className={`flex items-center gap-3 rounded-lg px-2.5 py-1.5 transition-colors duration-500 ${
            i === active ? 'bg-ink/[0.07]' : ''
          }`}
        >
          <span className={`text-[11px] tabular-nums ${i === active ? 'text-accent' : 'text-ink-faint'}`}>{time}</span>
          <span className={`h-2 flex-1 rounded-full ${i === active ? 'bg-ink/30' : 'bg-ink/[0.1]'}`} />
        </div>
      ))}
    </div>
  );
}

function LibraryVisual() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {[88, 70, 80].map((w, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <ClockCounterClockwise size={14} className="shrink-0 text-ink-faint" />
          <span className="h-2 rounded-full bg-ink/[0.1]" style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  );
}

const CARDS = [
  {
    icon: Microphone,
    title: 'AI transcription',
    text: 'Convert audio and video into timecoded transcripts from a link or a file.',
    visual: WaveVisual,
  },
  {
    icon: DownloadSimple,
    title: 'Export',
    text: 'Download subtitles or plain text in the format you need.',
    visual: ExportVisual,
  },
  {
    icon: MagnifyingGlass,
    title: 'Search',
    text: 'Find any word inside a transcript and see every line it appears in.',
    visual: SearchVisual,
  },
  {
    icon: Translate,
    title: 'Hindi, English or auto-detect',
    text: 'Choose the spoken language before you generate.',
    visual: LanguageVisual,
  },
  {
    icon: PlayCircle,
    title: 'Follow along',
    text: 'Play a YouTube link or your own audio next to the transcript. Click a line to jump there.',
    visual: FollowVisual,
  },
  {
    icon: ClockCounterClockwise,
    title: 'A saved library',
    text: 'Every transcript you create is saved to your history, ready to reopen, search and export.',
    visual: LibraryVisual,
  },
];

export default function WhatYouCanDo() {
  return (
    <section id="features" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28 font-sans">
      <Reveal className="max-w-[640px]">
        <p className="text-[13px] font-medium text-ink-subtle">What you can do</p>
        <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]">
          Everything you need to turn speech into text.
        </h2>
      </Reveal>

      <div className="mt-16 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(({ icon: Icon, title, text, visual: Visual }, index) => (
          <Reveal key={title} delay={(index % 3) * 0.06}>
            <article className="group flex h-full flex-col justify-between rounded-3xl bg-surface p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-pop">
              <div>
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink/[0.06] text-ink">
                  <Icon size={22} weight="duotone" aria-hidden="true" />
                </span>
                <h3 className="mt-6 text-[18px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
                <p className="mt-2 text-[14px] leading-[1.7] text-ink-muted">{text}</p>
              </div>
              <div className="mt-8 min-h-[56px]">
                <Visual />
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}