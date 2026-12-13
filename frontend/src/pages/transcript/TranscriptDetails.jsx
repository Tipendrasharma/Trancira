import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Copy,
  Check,
  DownloadSimple,
  Trash,
  MagnifyingGlass,
  FileAudio,
  Video,
  YoutubeLogo,
  InstagramLogo,
  FacebookLogo,
  Globe,
  CaretDown,
} from '@phosphor-icons/react';

import { transcriptService } from '../../services/transcript/transcript.service';
import DeleteModal from '../../components/transcript/DeleteModal';
import MediaPlayer from '../../components/workspace/MediaPlayer';
import { notifyTranscriptsChanged } from '../../utils/liveEvents';
import { formatTimecode, getYouTubeId, findActiveIndex } from '../../utils/transcript';

const EXPORT_FORMATS = [
  { id: 'srt', label: '.srt subtitles' },
  { id: 'vtt', label: '.vtt subtitles' },
  { id: 'txt', label: '.txt plain text' },
];

const dateFormatter = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Wraps search matches in <mark>. Safe: builds React nodes, never injects HTML.
const highlight = (text = '', query = '') => {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'ig'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="rounded bg-accent/25 px-0.5 text-ink">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

const renderSourceIcon = (source, name = '') => {
  const common = { size: 16, 'aria-hidden': true };
  if (source === 'video-url') {
    if (name.includes('youtu')) return <YoutubeLogo {...common} weight="fill" className="text-red-500" />;
    if (name.includes('insta')) return <InstagramLogo {...common} weight="fill" className="text-pink-500" />;
    if (name.includes('facebook')) return <FacebookLogo {...common} weight="fill" className="text-blue-500" />;
    return <Globe {...common} weight="duotone" className="text-ink-muted" />;
  }
  if (source === 'video-file') return <Video {...common} weight="duotone" className="text-ink-muted" />;
  return <FileAudio {...common} weight="duotone" className="text-ink-muted" />;
};

const secondaryButton =
  'inline-flex h-10 items-center gap-2 rounded-full bg-ink/[0.07] px-4 text-[13px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.12] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30';

export default function TranscriptDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('segments'); // 'segments' | 'full'
  const [filterQuery, setFilterQuery] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [copiedSegmentIdx, setCopiedSegmentIdx] = useState(null);
  const [downloadDropdown, setDownloadDropdown] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const timersRef = useRef([]);

  // ---- Video sync ----
  const playerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [following, setFollowing] = useState(true);

  // Only YouTube links can be replayed here. Uploaded files are not kept on the server after transcription.
  const mediaSource = useMemo(() => {
    if (data?.source !== 'video-url') return null;
    const videoId = getYouTubeId(data.originalFileName);
    return videoId ? { kind: 'youtube', videoId } : null;
  }, [data]);

  const handlePlayerTime = useCallback(
    (seconds) => setActiveIndex(findActiveIndex(data?.segments, seconds)),
    [data?.segments]
  );
  const handleSeek = useCallback((seconds) => {
    setFollowing(true);
    playerRef.current?.seekTo(seconds);
  }, []);
  const pauseFollow = useCallback(() => setFollowing(false), []);

  // Keep the playing line in view, unless the reader scrolled away on purpose.
  useEffect(() => {
    if (!mediaSource || !following || activeIndex < 0) return;
    document
      .querySelector(`[data-seg="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [activeIndex, following, mediaSource, reduceMotion]);

  // Clear pending "copied" timers on unmount.
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // Fetch by id. `cancelled` stops a slow older request from overwriting a newer one.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        const res = await transcriptService.getTranscriptById(id);
        if (cancelled) return;
        setData(res.transcript || res.data || res);
      } catch {
        if (cancelled) return;
        toast.error('Transcript not found or failed to load');
        setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // Close export menu on outside click / Escape
  useEffect(() => {
    if (!downloadDropdown) return;
    const onPointerDown = (e) => {
      if (!e.target.closest?.('[data-export-menu]')) setDownloadDropdown(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDownloadDropdown(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [downloadDropdown]);

  // Readable topic title
  const smartTitle = useMemo(() => {
    if (!data) return 'Transcript';
    if (!data.originalFileName?.startsWith('http')) {
      return data.originalFileName || 'Untitled audio recording';
    }
    if (data.transcript && data.transcript.trim().length > 0) {
      const words = data.transcript.trim().split(/\s+/).slice(0, 7).join(' ');
      return words.charAt(0).toUpperCase() + words.slice(1) + '...';
    }
    try {
      const url = new URL(data.originalFileName);
      return `Recording from ${url.hostname.replace('www.', '')}`;
    } catch {
      return 'Online media stream';
    }
  }, [data]);

  const sourceSubtext = useMemo(() => {
    if (!data?.originalFileName?.startsWith('http')) {
      return data?.source?.replace('-', ' ') || 'audio file';
    }
    try {
      const url = new URL(data.originalFileName);
      const path = url.pathname.slice(0, 18);
      return `${url.hostname.replace('www.', '')}${path && path !== '/' ? path + '...' : ''}`;
    } catch {
      return 'External URL';
    }
  }, [data]);

  // Keep original index so keys stay stable while filtering.
  const filteredSegments = useMemo(() => {
    const segments = data?.segments || [];
    const q = filterQuery.trim().toLowerCase();
    const indexed = segments.map((seg, index) => ({ seg, index }));
    if (!q) return indexed;
    return indexed.filter(({ seg }) => seg.text?.toLowerCase().includes(q));
  }, [data?.segments, filterQuery]);

  const totalSegments = data?.segments?.length || 0;

  // Set a "copied" flag, then reset it after `ms`.
  const flashCopied = (setter, value, resetValue, ms) => {
    setter(value);
    timersRef.current.push(setTimeout(() => setter(resetValue), ms));
  };

  const handleCopyAll = async () => {
    if (!data?.transcript) return;
    try {
      await navigator.clipboard.writeText(data.transcript);
      toast.success('Transcript copied');
      flashCopied(setIsCopied, true, false, 2000);
    } catch {
      toast.error('Copy failed');
    }
  };

  const handleCopySegment = async (idx, text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Line copied');
      flashCopied(setCopiedSegmentIdx, idx, null, 1500);
    } catch {
      toast.error('Copy failed');
    }
  };

  const handleDownload = async (format) => {
    setDownloadDropdown(false);
    try {
      toast.loading(`Preparing .${format}`, { id: 'details-dl' });
      await transcriptService.downloadTranscript(id, format, smartTitle);
      toast.success('Downloaded', { id: 'details-dl' });
    } catch {
      toast.error('Download failed', { id: 'details-dl' });
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    try {
      await transcriptService.deleteTranscript(id);
      toast.success('Transcript removed');
      notifyTranscriptsChanged();
      navigate('/dashboard/history', { replace: true });
    } catch {
      toast.error('Delete failed');
    } finally {
      setIsDeleting(false);
    }
  };

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div
        className="mx-auto w-full max-w-[1080px] space-y-5 px-6 py-12 font-sans"
        aria-busy="true"
        aria-label="Loading transcript"
      >
        <div className="h-4 w-28 rounded-md bg-ink/[0.04] motion-safe:animate-pulse" />
        <div className="h-10 w-3/5 rounded-lg bg-ink/[0.05] motion-safe:animate-pulse" />
        <div className="h-4 w-2/5 rounded-md bg-ink/[0.04] motion-safe:animate-pulse" />
        <div className="space-y-3 pt-10">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-12 rounded-xl bg-ink/[0.03] motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  /* ---------- Not found ---------- */
  if (!data) {
    return (
      <div className="mx-auto w-full max-w-[480px] px-6 py-28 text-center font-sans antialiased">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">Transcript not found</h1>
        <p className="mt-3 text-[14px] leading-relaxed text-ink-subtle">
          This recording may have been deleted, or the link is invalid.
        </p>
        <Link
          to="/dashboard/history"
          className="mt-8 inline-flex h-11 items-center rounded-full bg-cta px-6 text-[14px] font-medium text-cta-text transition-colors hover:bg-cta/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50"
        >
          Back to library
        </Link>
      </div>
    );
  }

  const hasSegments = totalSegments > 0;
  const showPlayer = !!mediaSource && viewMode === 'segments' && hasSegments;

  return (
    <div className="mx-auto w-full max-w-[1080px] px-6 py-12 font-sans text-ink antialiased selection:bg-cta selection:text-cta-text">
      {/* Back */}
      <motion.div {...enter(0)} className="mb-8">
        <Link
          to="/dashboard/history"
          className="group inline-flex items-center gap-2 rounded-sm text-[13px] text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
          <ArrowLeft
            size={14}
            weight="bold"
            aria-hidden="true"
            className="transition-transform duration-150 group-hover:-translate-x-0.5"
          />
          Transcripts
        </Link>
      </motion.div>

      {/* Header */}
      <motion.header
        {...enter(0.05)}
        className="mb-12 flex flex-col justify-between gap-8 md:flex-row md:items-end"
      >
        <div className="min-w-0 max-w-[720px]">
          <h1 className="text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[38px]">
            {smartTitle}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-subtle">
            <span className="flex items-center gap-2">
              {renderSourceIcon(data.source, data.originalFileName)}
              <span className="max-w-[260px] truncate" title={data.originalFileName}>
                {sourceSubtext}
              </span>
            </span>
            <span className="uppercase">
              {data.language || 'Auto'}
              {data.languageProbability ? (
                <span className="ml-1.5 normal-case tabular-nums text-ink-faint">
                  {Math.round(data.languageProbability * 100)}%
                </span>
              ) : null}
            </span>
            {data.createdAt && <span className="tabular-nums">{dateFormatter.format(new Date(data.createdAt))}</span>}
          </div>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-cta px-5 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {isCopied ? <Check size={15} weight="bold" className="text-cta-text" /> : <Copy size={15} />}
            {isCopied ? 'Copied' : 'Copy text'}
          </button>

          <div className="relative" data-export-menu>
            <button
              type="button"
              onClick={() => setDownloadDropdown((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={downloadDropdown}
              className={secondaryButton}
            >
              <DownloadSimple size={15} />
              Export
              <CaretDown size={11} weight="bold" className="text-ink-muted" />
            </button>

            {downloadDropdown && (
              <div
                role="menu"
                className="absolute right-0 top-full z-30 mt-2 w-48 rounded-xl bg-popover p-1.5 shadow-pop"
              >
                {EXPORT_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    role="menuitem"
                    onClick={() => handleDownload(fmt.id)}
                    className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.08] hover:text-ink focus-visible:bg-ink/[0.08] focus-visible:outline-none"
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            aria-label="Delete transcript"
            title="Delete transcript"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
          >
            <Trash size={17} />
          </button>
        </div>
      </motion.header>

      {/* View switch + search */}
      <motion.div
        {...enter(0.1)}
        className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-1.5" role="group" aria-label="Transcript view">
          {[
            { id: 'segments', label: 'Timecodes' },
            { id: 'full', label: 'Full text' },
          ].map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setViewMode(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 ${
                  active ? 'bg-cta font-medium text-cta-text' : 'text-ink-muted hover:bg-ink/[0.07] hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {viewMode === 'segments' && hasSegments && (
          <div className="relative w-full sm:w-80">
            <MagnifyingGlass
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Search this transcript"
              aria-label="Search this transcript"
              className="h-10 w-full rounded-xl bg-ink/[0.045] pl-10 pr-4 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:bg-ink/[0.07] focus:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-ink/25 [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
        )}
      </motion.div>

      {/* Transcript */}
      <motion.main
        {...enter(0.15)}
        onWheel={pauseFollow}
        onTouchMove={pauseFollow}
        className={`min-h-[320px] ${showPlayer ? 'grid grid-cols-1 items-start gap-x-12 gap-y-8 lg:grid-cols-12' : ''}`}
      >
        <div className={showPlayer ? 'lg:col-span-7' : ''}>
        {viewMode === 'segments' ? (
          !hasSegments ? (
            <p className="py-16 text-[14px] text-ink-subtle">
              No timecoded segments for this transcript. Switch to Full text to read it.
            </p>
          ) : filteredSegments.length > 0 ? (
            <>
              {filterQuery.trim() && (
                <p className="mb-3 px-3 text-[13px] tabular-nums text-ink-subtle" role="status" aria-live="polite">
                  {filteredSegments.length} of {totalSegments} lines
                </p>
              )}
              <ul className="max-w-[900px]">
                {filteredSegments.map(({ seg, index }) => (
                  <li key={index} data-seg={index}>
                    <div className={`group flex flex-col gap-1 rounded-xl px-3 py-3 transition-colors duration-150 hover:bg-ink/[0.035] focus-within:bg-ink/[0.035] sm:flex-row sm:items-start sm:gap-6 ${index === activeIndex ? 'bg-ink/[0.06]' : ''}`}>
                      {mediaSource ? (
                        <button
                          type="button"
                          onClick={() => handleSeek(seg.start)}
                          aria-current={index === activeIndex ? 'true' : undefined}
                          className="flex flex-1 flex-col gap-1 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:flex-row sm:gap-6"
                        >
                          <span
                            className={`w-[88px] shrink-0 pt-[3px] text-[12px] tabular-nums select-none ${
                              index === activeIndex ? 'text-accent' : 'text-ink-faint group-hover:text-accent'
                            }`}
                          >
                            {formatTimecode(seg.start)}
                          </span>
                          <span
                            className={`flex-1 select-text text-[15px] leading-[1.7] ${
                              index === activeIndex ? 'text-ink' : 'text-ink-soft'
                            }`}
                          >
                            {highlight(seg.text, filterQuery)}
                          </span>
                        </button>
                      ) : (
                        <>
                          <span className="w-[88px] shrink-0 pt-[3px] text-[12px] tabular-nums text-ink-faint select-none">
                            {formatTimecode(seg.start)}
                          </span>
                          <p className="flex-1 text-[15px] leading-[1.7] text-ink">{highlight(seg.text, filterQuery)}</p>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopySegment(index, seg.text)}
                        aria-label={`Copy line at ${formatTimecode(seg.start)}`}
                        title="Copy line"
                        className="self-start rounded-lg p-1.5 text-ink-subtle transition-all hover:bg-ink/[0.08] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      >
                        {copiedSegmentIdx === index ? (
                          <Check size={15} weight="bold" className="text-success" />
                        ) : (
                          <Copy size={15} />
                        )}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="py-16 text-[14px] text-ink-subtle">No lines match &ldquo;{filterQuery}&rdquo;.</p>
          )
        ) : (
          <article className="max-w-[720px] px-3">
            <p className="whitespace-pre-wrap text-[16px] leading-[1.85] text-ink">
              {data.transcript || 'No continuous transcript text available.'}
            </p>
          </article>
        )}
        </div>

        {showPlayer && (
          <div className="space-y-3 lg:sticky lg:top-8 lg:col-span-5">
            <MediaPlayer ref={playerRef} source={mediaSource} onTime={handlePlayerTime} />
            <p className="text-[13px] text-ink-subtle">Click any line to jump to that moment.</p>
          </div>
        )}

        {showPlayer && !following && activeIndex >= 0 && (
          <button
            type="button"
            onClick={() => setFollowing(true)}
            className="fixed bottom-6 left-1/2 z-20 -translate-x-1/2 rounded-full bg-cta px-4 py-2 text-[13px] font-medium text-cta-text shadow-pop transition-all hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
          >
            Follow playback
          </button>
        )}
      </motion.main>

      <DeleteModal
        isOpen={deleteModalOpen}
        fileName={smartTitle}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}