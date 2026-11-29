import { 
  VideoCamera, 
  GraduationCap, 
  Subtitles, 
  Buildings,
  ArrowRight
} from '@phosphor-icons/react';

const useCases = [
  {
    icon: VideoCamera,
    title: 'Creators & Video Editors',
    desc: 'Pull captions from your videos to repurpose as blog posts, show notes, Shorts, Reels captions, or subtitle drafts for Premiere Pro & CapCut.',
    tag: 'Content Repurposing',
  },
  {
    icon: GraduationCap,
    title: 'Students & Researchers',
    desc: 'Convert lectures, qualitative interviews, and thesis recordings into searchable text so you can quote, search, and review at 300 words/minute.',
    tag: 'Academic Research',
  },
  {
    icon: Subtitles,
    title: 'Accessibility & Localization',
    desc: 'Download frame-accurate .SRT or .VTT files to meet broadcast accessibility standards and improve audience reach across languages.',
    tag: 'Global Subtitles',
  },
  {
    icon: Buildings,
    title: 'Corporate & Media Houses',
    desc: 'Document board meetings, press briefings, and interviews with zero data retention. Audio binaries are purged post-transcription.',
    tag: 'Enterprise Confidential',
  },
];

export default function WhenToUseSection() {
  return (
    <section className="mt-24 pt-16 border-t border-zinc-200 dark:border-white/[0.08] text-left font-sans select-none">
      
      {/* Header */}
      <div className="text-center max-w-[620px] mx-auto mb-14">
        <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Versatile Media Workflows
        </span>
        <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-zinc-950 dark:text-white mt-2 leading-tight">
          When to use an AI transcript generator
        </h2>
        <p className="text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
          Use this studio when you need frame-accurate text quickly for notes, subtitles, documentation, or content repurposing.
        </p>
      </div>

      {/* 4 Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {useCases.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className="rounded-2xl p-6 sm:p-7 bg-white dark:bg-[#0f0f13] border border-zinc-200/90 dark:border-white/[0.08] shadow-sm dark:shadow-xl flex flex-col justify-between hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-[#16161c] border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-800 dark:text-zinc-200">
                    <Icon size={20} weight="duotone" />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                    {item.tag}
                  </span>
                </div>

                <h3 className="text-[17px] font-bold text-zinc-950 dark:text-white tracking-tight">
                  {item.title}
                </h3>
                <p className="text-[13px] text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center text-[12px] font-medium text-blue-600 dark:text-blue-400">
                <span>Optimized pipeline</span>
                <ArrowRight size={13} weight="bold" className="ml-1" />
              </div>
            </div>
          );
        })}
      </div>

    </section>
  );
}