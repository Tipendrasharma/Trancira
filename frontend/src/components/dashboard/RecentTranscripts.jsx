import { Link } from 'react-router-dom';
import { CircleNotch, FileAudio, Globe, Video, WarningCircle, YoutubeLogo } from '@phosphor-icons/react';

import { classifySource, getSmartTitle } from '../../utils/transcriptMeta';
import { getFailureReason, languageLabel } from '../../utils/dashboardStats';
import { truncateFileName } from '../../utils/formatFileName';
import { timeAgo } from '../../utils/timeAgo';

function SourceIcon({ item }) {
  const common = { size: 18, 'aria-hidden': true };
  switch (classifySource(item)) {
    case 'youtube':
      return <YoutubeLogo {...common} weight="fill" className="text-red-500" />;
    case 'links':
      return <Globe {...common} weight="duotone" className="text-ink-subtle" />;
    case 'video-file':
      return <Video {...common} weight="duotone" className="text-ink-subtle" />;
    default:
      return <FileAudio {...common} weight="duotone" className="text-ink-subtle" />;
  }
}

const rowBase = '-mx-3 flex items-center gap-4 rounded-xl px-3 py-3.5';

export default function RecentTranscripts({ items }) {
  return (
    <section aria-labelledby="recent-title" className="font-sans">
      <div className="flex items-end justify-between gap-4">
        <h2 id="recent-title" className="text-[20px] font-semibold tracking-[-0.025em] text-ink">
          Recent transcripts
        </h2>
        <Link
          to="/dashboard/history"
          className="rounded-md text-[13px] text-ink-muted underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          View all
        </Link>
      </div>

      <ul className="mt-5">
        {items.map((item) => {
          const title = truncateFileName(getSmartTitle(item));
          const isProcessing = item.status === 'processing';
          const isFailed = item.status === 'failed';

          // A job that is still running or has failed has no transcript to open.
          if (isProcessing || isFailed) {
            const reason = getFailureReason(item);
            return (
              <li key={item._id}>
                <div className={rowBase}>
                  <span className="shrink-0">
                    {isProcessing ? (
                      <CircleNotch size={18} weight="bold" aria-hidden="true" className="text-accent motion-safe:animate-spin" />
                    ) : (
                      <WarningCircle size={18} weight="fill" aria-hidden="true" className="text-danger" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-ink-soft">{title}</span>
                    <span className={`mt-0.5 block text-[13px] ${isFailed ? 'text-danger' : 'text-ink-subtle'}`}>
                      {isProcessing ? 'Processing now' : reason ? `Failed: ${reason}` : 'Failed'} · {timeAgo(item.createdAt)}
                    </span>
                  </span>
                </div>
              </li>
            );
          }

          return (
            <li key={item._id}>
              <Link
                to={`/dashboard/transcript/${item._id}`}
                className={`${rowBase} transition-colors duration-150 hover:bg-ink/[0.035] focus-visible:bg-ink/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25`}
              >
                <span className="shrink-0">
                  <SourceIcon item={item} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-ink">{title}</span>
                  <span className="mt-0.5 block text-[13px] text-ink-subtle">{timeAgo(item.createdAt)}</span>
                </span>
                <span className="hidden shrink-0 text-[13px] text-ink-subtle sm:block">{languageLabel(item.language)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}