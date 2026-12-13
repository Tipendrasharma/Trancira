import { useEffect, useState } from 'react';
import { ArrowClockwise } from '@phosphor-icons/react';

import { shortAgo } from '../../utils/timeAgo';

// Ticks every second on its own, so only this small piece re-renders.
function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const TONES = {
  ready: { dot: 'bg-success', label: 'Live' },
  stale: { dot: 'bg-warning', label: 'Not refreshing' },
  error: { dot: 'bg-danger', label: 'Offline' },
  loading: { dot: 'bg-ink-faint', label: 'Connecting' },
};

export default function LiveStatus({ status, updatedAt, isRefreshing, onRefresh }) {
  const now = useNow();
  const tone = TONES[status] || TONES.loading;

  return (
    <div className="flex items-center gap-3 text-[13px] text-ink-subtle">
      <span className="flex items-center gap-2">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          {status === 'ready' && (
            <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 motion-safe:animate-ping" />
          )}
          <span className={`relative inline-flex h-2 w-2 rounded-full ${tone.dot}`} />
        </span>
        <span className="font-medium text-ink-muted">{tone.label}</span>
        {/* Announced only when the status changes, not every second */}
        <span className="sr-only" role="status">
          {tone.label}
        </span>
        {updatedAt && <span className="tabular-nums">Updated {shortAgo(updatedAt, now)}</span>}
      </span>

      <button
        type="button"
        onClick={onRefresh}
        disabled={isRefreshing}
        aria-label="Refresh now"
        title="Refresh now"
        className="grid h-8 w-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
      >
        <ArrowClockwise size={15} weight="bold" aria-hidden="true" className={isRefreshing ? 'motion-safe:animate-spin' : ''} />
      </button>
    </div>
  );
}