// File: frontend/src/components/landing/HowItWorks.jsx

import Reveal from './Reveal';
import ThemedShot from './ThemedShot';

// 1. Assets folder se teeno images ko import karein
import ingestInputImg from '../../assets/ingest-input.webp';
import importPreviewImg from '../../assets/import-preview.webp';
import transcriptExportImg from '../../assets/transcript-export.webp';

const STEPS = [
  {
    number: '01',
    title: 'Add your media',
    text: 'Paste a link from YouTube, Instagram, Facebook or TikTok, or drop in an MP3, WAV, M4A, MP4 or MOV file up to 500 MB.',
    image: {
      src: ingestInputImg, // <-- Imported asset
      alt: 'The link field and file upload area',
      width: 875,
      height: 570,
    },
  },
  {
    number: '02',
    title: 'Choose the language and generate',
    text: 'Pick Hindi, English or auto-detect, check the preview, then generate. You can follow the progress while the transcript is built.',
    image: {
      src: importPreviewImg, // <-- Imported asset
      alt: 'An imported YouTube video with a language selector and a Generate transcript button',
      width: 1588,
      height: 977,
    },
  },
  {
    number: '03',
    title: 'Read, search and export',
    text: 'Read the transcript with timecodes, switch to full text, search it, copy it, or export it as SRT, VTT or TXT.',
    image: {
      src: transcriptExportImg, // <-- Imported asset
      alt: 'A transcript with timecodes and an export menu showing SRT, VTT and TXT',
      width: 1600,
      height: 975,
    },
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-[1080px] scroll-mt-24 px-6 py-28 font-sans">
      <Reveal className="max-w-[640px]">
        <p className="text-[13px] font-medium text-ink-subtle">How it works</p>
        <h2 className="mt-3 text-[34px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[46px]">
          From link to transcript in three steps.
        </h2>
      </Reveal>

      <div className="mt-20 space-y-28">
        {STEPS.map((step, index) => (
          <Reveal key={step.number}>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div className={`lg:col-span-5 ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
                <p className="text-[14px] font-medium tabular-nums text-ink-faint">{step.number}</p>
                <h3 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-4 max-w-[420px] text-[16px] leading-[1.7] text-ink-muted">{step.text}</p>
              </div>

              <div className={`lg:col-span-7 ${index % 2 === 1 ? 'lg:order-1' : ''}`}>
                <ThemedShot {...step.image} />
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}