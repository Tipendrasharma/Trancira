import {
  CircleHalf,
  ClockCounterClockwise,
  Clock,
  DownloadSimple,
  LinkSimple,
  MagnifyingGlass,
  PlayCircle,
  Translate,
} from '@phosphor-icons/react';

import Reveal from './Reveal';

// Every line here describes something the app does today.
const FEATURES = [
  {
    icon: LinkSimple,
    title: 'Links and files',
    text: 'YouTube, Instagram, Facebook and TikTok links, or MP3, WAV, M4A, MP4 and MOV files up to 500 MB.',
  },
  {
    icon: Translate,
    title: 'Hindi, English or auto-detect',
    text: 'Choose the spoken language before you generate.',
  },
  {
    icon: Clock,
    title: 'Timecoded lines',
    text: 'Every line starts with the time it was spoken.',
  },
  {
    icon: PlayCircle,
    title: 'Follow along with the video',
    text: 'Play a YouTube link beside the transcript. Click any line to jump to that moment, and the current line follows playback.',
  },
  {
    icon: MagnifyingGlass,
    title: 'Search and copy',
    text: 'Find words inside a transcript, copy a single line, or copy all of it.',
  },
  {
    icon: DownloadSimple,
    title: 'SRT, VTT and TXT',
    text: 'Export subtitles or plain text in one click.',
  },
  {
    icon: ClockCounterClockwise,
    title: 'A saved library',
    text: 'Every transcript you create is saved to your history, so you can reopen, search and export it later.',
  },
  {
    icon: CircleHalf,
    title: 'Light and dark themes',
    text: 'Switch between them at any time. The app remembers your choice.',
  },
];

export default function FeaturesGrid() {
  return (
    <section id="features" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28 font-sans">
      <Reveal className="max-w-[640px]">
        <p className="text-[13px] font-medium text-ink-subtle">Features</p>
        <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]">
          Everything you need to turn speech into text.
        </h2>
      </Reveal>

      <Reveal delay={0.05}>
        <ul className="mt-16 grid grid-cols-1 gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon size={24} weight="duotone" aria-hidden="true" className="text-ink-muted" />
              <h3 className="mt-5 text-[16px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
              <p className="mt-2 text-[14px] leading-[1.7] text-ink-muted">{text}</p>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}