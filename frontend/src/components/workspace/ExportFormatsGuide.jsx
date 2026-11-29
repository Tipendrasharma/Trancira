import { DownloadSimple } from '@phosphor-icons/react';

const formats = [
  {
    ext: '.SRT',
    name: 'SubRip Subtitles',
    target: 'Premiere Pro, DaVinci Resolve, Final Cut & CapCut',
    desc: 'The global standard for video editing. Frame-accurate millisecond start and end boundaries for effortless timeline sync.',
  },
  {
    ext: '.VTT',
    name: 'WebVTT Captions',
    target: 'HTML5 Video, YouTube Studio & Web Players',
    desc: 'Native web video caption track supporting CSS positioning, styling cues, and seamless web browser accessibility.',
  },
  {
    ext: '.TXT',
    name: 'Plain Text Document',
    target: 'Articles, Show Notes & AI Summarization',
    desc: 'Clean, continuous transcript without timestamp clutter. Perfect for reading, drafting newsletters, or feeding to LLMs for RAG.',
  },
  {
    ext: '.JSON',
    name: 'Programmatic Schema',
    target: 'Developer APIs & Automated Pipelines',
    desc: 'Structured machine-readable output with discrete word-level arrays, confidence probabilities, and language telemetry.',
  },
];

export default function ExportFormatsGuide() {
  return (
    <section className="mt-24 pt-16 border-t border-zinc-200 dark:border-white/[0.08] text-left font-sans select-none">
      
      {/* Header */}
      <div className="text-center max-w-[620px] mx-auto mb-14">
        <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Delivery Pipeline
        </span>
        <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-zinc-950 dark:text-white mt-2 leading-tight">
          Ready-to-publish assets for every workflow
        </h2>
        <p className="text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
          One-click downloads formatted specifically for professional video timelines and developer APIs.
        </p>
      </div>

      {/* Formats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {formats.map((fmt, idx) => (
          <div
            key={idx}
            className="rounded-2xl p-5 bg-white dark:bg-[#0f0f13] border border-zinc-200/90 dark:border-white/[0.08] shadow-sm dark:shadow-xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-[#16161c] border border-zinc-200 dark:border-zinc-800 font-mono text-[13px] font-bold text-zinc-900 dark:text-white">
                  {fmt.ext}
                </span>
                <DownloadSimple size={15} className="text-zinc-400" />
              </div>

              <h3 className="text-[15px] font-bold text-zinc-950 dark:text-white tracking-tight">
                {fmt.name}
              </h3>
              <p className="text-[11px] font-mono text-blue-600 dark:text-blue-400 mt-1">
                {fmt.target}
              </p>
              <p className="text-[12px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
                {fmt.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

    </section>
  );
}