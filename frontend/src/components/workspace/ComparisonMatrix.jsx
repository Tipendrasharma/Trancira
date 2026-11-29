import { Check, X } from '@phosphor-icons/react';

const rows = [
  {
    feature: 'Processing Speed',
    manual: '4 – 8 hours',
    generic: '15 – 30 mins',
    audioIntel: '< 30 seconds (10x Realtime)',
  },
  {
    feature: 'Accuracy Benchmark',
    manual: '~90% (Typo prone)',
    generic: '~82% (Frequent mistranslations)',
    audioIntel: '98.4% (Whisper Large-v3)',
  },
  {
    feature: 'Native Subtitle Sync (.SRT/.VTT)',
    manual: false,
    generic: 'Basic blocks only',
    audioIntel: 'Frame-Accurate Milliseconds',
  },
  {
    feature: 'Direct YouTube, Insta & FB Links',
    manual: false,
    generic: false,
    audioIntel: true,
  },
  {
    feature: 'Synced Karaoke Player (Click-to-Seek)',
    manual: false,
    generic: false,
    audioIntel: true,
  },
  {
    feature: 'Data Sovereignty & Privacy',
    manual: 'Human listens to audio',
    generic: 'Retention for AI training',
    audioIntel: '100% Ephemeral (Purged post-decode)',
  },
];

export default function ComparisonMatrix() {
  return (
    <section className="mt-24 pt-16 border-t border-zinc-200 dark:border-white/[0.08] text-left font-sans select-none">
      
      {/* Header */}
      <div className="text-center max-w-[620px] mx-auto mb-14">
        <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
          Benchmark Evaluation
        </span>
        <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight text-zinc-950 dark:text-white mt-2 leading-tight">
          Manual transcription is dead. See the difference.
        </h2>
        <p className="text-[15px] text-zinc-600 dark:text-zinc-400 mt-3 leading-relaxed">
          Why creators and media engineering teams trust Audio Intel over outdated transcription workflows.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="w-full rounded-2xl border border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#0f0f13] overflow-hidden shadow-sm dark:shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#131318] text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                <th className="py-4 px-6 font-semibold">Capabilities</th>
                <th className="py-4 px-5 font-semibold text-center">Manual Freelancers</th>
                <th className="py-4 px-5 font-semibold text-center">Generic APIs</th>
                <th className="py-4 px-6 font-semibold text-center text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20">
                  Audio Intel Studio
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 font-sans">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-zinc-50/60 dark:hover:bg-white/[0.02] transition-colors">
                  <td className="py-4 px-6 font-medium text-zinc-950 dark:text-white">
                    {row.feature}
                  </td>

                  {/* Manual */}
                  <td className="py-4 px-5 text-center text-zinc-500 font-mono text-[12px]">
                    {row.manual === false ? (
                      <X size={15} weight="bold" className="text-zinc-400 mx-auto" />
                    ) : (
                      row.manual
                    )}
                  </td>

                  {/* Generic */}
                  <td className="py-4 px-5 text-center text-zinc-500 font-mono text-[12px]">
                    {row.generic === false ? (
                      <X size={15} weight="bold" className="text-zinc-400 mx-auto" />
                    ) : (
                      row.generic
                    )}
                  </td>

                  {/* Audio Intel */}
                  <td className="py-4 px-6 text-center font-semibold text-zinc-950 dark:text-white bg-blue-50/30 dark:bg-blue-950/10">
                    {row.audioIntel === true ? (
                      <Check size={16} weight="bold" className="text-emerald-500 mx-auto" />
                    ) : (
                      <span className="font-mono text-[12px] text-blue-600 dark:text-blue-400">
                        {row.audioIntel}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </section>
  );
}