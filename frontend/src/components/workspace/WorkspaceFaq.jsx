import { useState } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';

const faqs = [
  {
    q: 'How accurate is the transcription engine?',
    a: 'We leverage state-of-the-art OpenAI Whisper models (whisper-large-v3-turbo) running on high-speed Groq LPUs, consistently achieving 98%+ accuracy across clear audio, podcasts, and diverse accents.',
  },
  {
    q: 'Does it support Hindi, Hinglish, and regional languages without translating to English?',
    a: 'Yes! Unlike generic speech tools that force-translate everything to English, our engine allows you to lock the language to Hindi (हिंदी) so that your original spoken words are transcribed faithfully in pure Devanagari or verbatim phonetic text.',
  },
  {
    q: 'Which video links can I transcribe directly?',
    a: 'You can paste public links from YouTube, Instagram Reels, Facebook Videos, and TikTok. Our backend pipeline extracts the high-bitrate audio track directly without requiring you to download bulky video files.',
  },
  {
    q: 'What is the maximum upload file size for local media?',
    a: 'You can upload local audio and video files (MP3, WAV, M4A, MP4, MOV, WEBM) up to 500MB per file with automatic chunked streaming.',
  },
  {
    q: 'Can I click on words in the transcript to jump to that part of the video?',
    a: 'Yes! Our interactive studio provides real-time Click-to-Seek. Simply click on any timecode or dialog line, and the video player immediately seeks to that exact millisecond and plays.',
  },
  {
    q: 'How do I use the exported subtitles in Premiere Pro or CapCut?',
    a: 'Click "Export" and choose ".SRT format". Then drag the downloaded .srt file directly onto your editing timeline in Adobe Premiere, DaVinci Resolve, Final Cut Pro, or CapCut. The subtitles will align with frame-accurate timing automatically.',
  },
  {
    q: 'Are my audio recordings and transcripts private?',
    a: 'Yes, 100%. We operate on strict ephemeral data sovereignty. Uploaded media is processed in memory streams and automatically deleted from the server immediately after transcription. We never use your proprietary voice data to train public models.',
  },
  {
    q: 'Is there a free tier to test the platform?',
    a: 'Yes! The Starter tier is forever free and gives you full access to test YouTube transcription, local audio uploads, timecode viewing, and .TXT exports without entering a credit card.',
  },
];

export default function WorkspaceFaq() {
  const [openIdx, setOpenIdx] = useState(null);

  const toggle = (idx) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section className="mt-24 pt-16 pb-12 border-t border-zinc-200 dark:border-white/[0.08] text-left font-sans select-none">
      
      {/* Header */}
      <div className="text-center max-w-[620px] mx-auto mb-14">
        <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Knowledge Base
        </span>
        <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-zinc-950 dark:text-white mt-2 leading-tight">
          Frequently asked questions
        </h2>
        <p className="text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
          Everything you need to know about transcription accuracy, subtitle sync, and data privacy.
        </p>
      </div>

      {/* Accordion List */}
      <div className="max-w-[820px] mx-auto space-y-3">
        {faqs.map((faq, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-white dark:bg-[#0f0f13] border border-zinc-200/90 dark:border-white/[0.08] overflow-hidden shadow-sm transition-colors"
          >
            <button
              onClick={() => toggle(idx)}
              className="w-full p-5 text-left flex items-center justify-between text-[15px] font-semibold text-zinc-950 dark:text-white cursor-pointer"
            >
              <span className="pr-4">{faq.q}</span>
              <CaretDown
                size={16}
                weight="bold"
                className={`text-zinc-400 shrink-0 transition-transform duration-200 ${
                  openIdx === idx ? 'rotate-180 text-zinc-950 dark:text-white' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {openIdx === idx && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <p className="px-5 pb-5 text-[14px] text-zinc-600 dark:text-zinc-400 leading-relaxed border-t border-zinc-100 dark:border-zinc-800/60 pt-3">
                    {faq.a}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

    </section>
  );
}