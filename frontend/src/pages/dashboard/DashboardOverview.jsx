// File: frontend/src/pages/dashboard/DashboardOverview.jsx

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { CircleNotch, Plus, WarningCircle } from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import { useLiveTranscripts } from '../../hooks/useLiveTranscripts';
import { buildDaily, computeStats } from '../../utils/dashboardStats';
import LiveStatus from '../../components/dashboard/LiveStatus';
import ActivityChart from '../../components/dashboard/ActivityChart';
import BreakdownList from '../../components/dashboard/BreakdownList';
import RecentTranscripts from '../../components/dashboard/RecentTranscripts';
import PlanUsage from '../../components/dashboard/PlanUsage';

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });

// Updated Stat tile with duration in small parentheses ( )
function Stat({ label, value, unit, duration, note }) {
  return (
    <div className="text-left font-sans">
      <p className="text-[13px] text-ink-subtle">{label}</p>
      
      <div className="mt-2 flex items-baseline flex-wrap gap-2">
        <span className="text-[36px] sm:text-[38px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
          {value}
        </span>

        {unit && (
          <span className="text-[14px] text-ink-muted font-normal">
            {unit}
          </span>
        )}

        {/* Chhota sa duration in parentheses ( ) */}
        {duration && (
          <span className="text-[16px] sm:text-[18px] text-ink-muted font-normal font-mono">
            ({duration})
          </span>
        )}
      </div>

      {note && <p className="mt-2.5 text-[13px] leading-snug text-ink-subtle">{note}</p>}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-16" aria-busy="true" aria-label="Loading your overview">
      <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="space-y-3">
            <div className="h-3.5 w-20 rounded bg-ink/[0.06] motion-safe:animate-pulse" />
            <div className="h-9 w-28 rounded bg-ink/[0.07] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <div className="h-56 rounded-2xl bg-ink/[0.04] motion-safe:animate-pulse" />
    </div>
  );
}

export default function DashboardOverview() {
  const { user, refreshUser } = useAuth();
  const reduceMotion = useReducedMotion();
  const { items, status, isRefreshing, updatedAt, refresh } = useLiveTranscripts();
  const [range, setRange] = useState(30);

  const stats = useMemo(() => computeStats(items), [items]);
  const daily = useMemo(() => buildDaily(items, range), [items, range]);

  const listSignature = useMemo(() => items.map((i) => `${i._id}:${i.status || ''}`).join('|'), [items]);
  useEffect(() => {
    if (typeof refreshUser === 'function') refreshUser();
  }, [listSignature]);

  const firstName = user?.fullName?.trim().split(/\s+/)[0];
  const hasData = items.length > 0;

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-12 font-sans text-ink antialiased selection:bg-cta selection:text-cta-text text-left">
      {/* Header */}
      <motion.header {...enter(0)} className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-[13px] text-ink-subtle select-none">
            <span>Studio</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink-soft">
              Overview
            </span>
          </nav>
          <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.035em] text-ink sm:text-[40px]">Overview</h1>
          <p className="mt-3 text-[15px] text-ink-muted">
            {firstName ? `Welcome back, ${firstName}. ` : ''}Everything you have transcribed, updated live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <LiveStatus status={status} updatedAt={updatedAt} isRefreshing={isRefreshing} onRefresh={refresh} />
          <Link
            to="/dashboard"
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-cta px-5 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            New transcript
          </Link>
        </div>
      </motion.header>

      {stats.jobs.processing > 0 && (
        <motion.p
          {...enter(0)}
          role="status"
          className="mt-8 flex items-center gap-2.5 text-[14px] text-ink-muted"
        >
          <CircleNotch size={16} weight="bold" aria-hidden="true" className="text-accent motion-safe:animate-spin" />
          {stats.jobs.processing} {stats.jobs.processing === 1 ? 'transcript is' : 'transcripts are'} being processed.
          This page updates on its own.
        </motion.p>
      )}

      <div className="mt-14">
        {status === 'loading' && <Skeleton />}

        {status === 'error' && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl bg-danger/[0.08] p-5">
            <WarningCircle size={22} weight="duotone" aria-hidden="true" className="mt-0.5 shrink-0 text-danger" />
            <div>
              <p className="text-[15px] font-medium text-ink">We could not load your transcripts.</p>
              <p className="mt-1 text-[14px] text-ink-muted">Check your connection. We will keep trying in the background.</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-3 rounded-md text-[13px] font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {(status === 'ready' || status === 'stale') && !hasData && (
          <motion.div {...enter(0.05)} className="py-20 text-center">
            <h2 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">No transcripts yet</h2>
            <p className="mx-auto mt-3 max-w-[380px] text-[15px] leading-relaxed text-ink-muted">
              Add a link or upload a file. Your numbers and charts will appear here as soon as the first transcript is done.
            </p>
            <Link
              to="/dashboard"
              className="mt-8 inline-flex h-11 items-center rounded-full bg-cta px-7 text-[14px] font-medium text-cta-text transition-colors hover:bg-cta/85"
            >
              Create your first transcript
            </Link>
          </motion.div>
        )}

        {(status === 'ready' || status === 'stale') && hasData && (
          <div className="space-y-20">
            {status === 'stale' && (
              <p role="status" className="text-[13px] text-warning">
                We could not refresh just now. These numbers are from your last successful update.
              </p>
            )}

            {/* ========================================================= */}
            {/* 4 CARDS: WORDS + DURATION IN SMALL ( ) PARENTHESES        */}
            {/* ========================================================= */}
            <motion.div {...enter(0.05)} className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
              
              {/* TILE 1: Transcripts + Total Duration in ( ) */}
              <Stat
                label="Transcripts"
                value={stats.total.toLocaleString()}
                duration={stats.totalDuration}
                note={`${stats.last7} in the last 7 days (${stats.last7Duration})`}
              />

              {/* TILE 2: This month + Month Duration in ( ) */}
              <Stat
                label="This month"
                value={stats.thisMonth.toLocaleString()}
                duration={stats.thisMonthDuration}
                note={monthFormat.format(new Date())}
              />

              {/* TILE 3: Audio Transcribed (Words + Duration in ( )) */}
              <Stat 
                label="Audio transcribed" 
                value={stats.audioWords.toLocaleString()}
                unit="words"
                duration={stats.audioDuration}
                note={`From ${stats.audioCount} uploaded audio files`}
              />

              {/* TILE 4: Total Spoken Words + Overall Duration in ( ) */}
              <Stat
                label="Total Words"
                value={stats.words.toLocaleString()}
                unit="words"
                duration={stats.totalDuration}
                note={`About ${Math.max(1, Math.ceil(stats.words / 200))} min of reading`}
              />
            </motion.div>

            {(user?.subscription || user?.credits || stats.jobRows.some((r) => r.key !== 'completed')) && (
              <motion.div {...enter(0.08)} className="grid grid-cols-1 gap-x-16 gap-y-16 md:grid-cols-2">
                <PlanUsage subscription={user?.subscription} credits={user?.credits} />
                {stats.jobRows.some((r) => r.key !== 'completed') && (
                  <BreakdownList title="Job status" rows={stats.jobRows} />
                )}
              </motion.div>
            )}

            <motion.div {...enter(0.1)}>
              <ActivityChart daily={daily} range={range} onRangeChange={setRange} />
            </motion.div>

            <motion.div {...enter(0.15)} className="grid grid-cols-1 gap-x-16 gap-y-16 md:grid-cols-2">
              <BreakdownList title="Where they come from" rows={stats.sourceRows} />
              <BreakdownList title="Languages" rows={stats.languageRows} />
            </motion.div>

            <motion.div {...enter(0.2)}>
              <RecentTranscripts items={stats.recent} />
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}