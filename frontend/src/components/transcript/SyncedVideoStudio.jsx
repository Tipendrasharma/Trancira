// File: frontend/src/components/workspace/SyncedVideoStudio.jsx

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  CaretDown,
  Check,
  Copy,
  DownloadSimple,
  MagnifyingGlass,
  ShareNetwork,
  TextAlignLeft,
  YoutubeLogo,
  Video,
} from '@phosphor-icons/react';

import AskAiPanel from './AskAiPanel';
import ShareModal from '../workspace/ShareModal';
import {
  REFLOW_OPTIONS,
  countWords,
  findActiveIndex,
  formatTimecode,
  getYouTubeId,
  reflowSegments,
} from '../../utils/transcript';
import { truncateFileName } from '../../utils/formatFileName';

const EXPORT_FORMATS = [
  { id: 'srt', label: '.srt subtitles' },
  { id: 'vtt', label: '.vtt subtitles' },
  { id: 'txt', label: '.txt plain text' },
];

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const highlight = (text = '', query = '') => {
  const q = query.trim();
  if (!q) return text;
  return text.split(new RegExp(`(${escapeRegExp(q)})`, 'ig')).map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={i} className="rounded bg-accent/25 px-0.5 text-ink">
        {part}
      </mark>
    ) : (
      part
    )
  );
};

const controlBase =
  'inline-flex h-10 items-center gap-2 rounded-full bg-ink/[0.06] px-4 text-[13px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 cursor-pointer';

// Memoised row with click-to-seek and active highlight
const Row = memo(function Row({ seg, index, isActive, query, canSeek, onSeek, onCopy, copied }) {
  const body = (
    <>
      <span
        className={`w-[64px] shrink-0 pt-[3px] text-[12px] font-mono tabular-nums select-none ${
          isActive ? 'text-accent font-bold' : 'text-ink-faint group-hover:text-accent'
        }`}
      >
        {formatTimecode(seg.start)}
      </span>
      <span
        className={`flex-1 select-text text-[15px] leading-[1.7] ${isActive ? 'text-ink font-semibold' : 'text-ink-soft'}`}
      >
        {highlight(seg.text, query)}
      </span>
    </>
  );

  return (
    <li data-index={index}>
      <div
        className={`group flex items-start gap-1 rounded-xl px-3 py-3 transition-colors duration-150 ${
          isActive ? 'bg-ink/[0.08] ring-1 ring-ink/15 shadow-sm' : 'hover:bg-ink/[0.035]'
        }`}
      >
        {canSeek ? (
          <button
            type="button"
            onClick={() => onSeek(seg.start)}
            aria-current={isActive ? 'true' : undefined}
            className="flex min-w-0 flex-1 flex-col gap-1 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:flex-row sm:gap-5 cursor-pointer"
          >
            {body}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:gap-5">{body}</div>
        )}

        <button
          type="button"
          onClick={() => onCopy(index, seg.text)}
          aria-label={`Copy line at ${formatTimecode(seg.start)}`}
          title="Copy"
          className="shrink-0 rounded-lg p-1.5 text-ink-subtle transition-all hover:bg-ink/[0.08] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
        >
          {copied ? <Check size={15} weight="bold" className="text-success" /> : <Copy size={15} />}
        </button>
      </div>
    </li>
  );
});

export default function SyncedVideoStudio({
  transcriptData,
  mediaSource,
  onDownload,
  onBack,
  backLabel = 'Back',
  isPublicView = false,
}) {
  const reduceMotion = useReducedMotion();

  const [reflow, setReflow] = useState(0);
  const [viewMode, setViewMode] = useState('timecodes'); // 'timecodes' | 'fulltext'
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [following, setFollowing] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [fileUrl, setFileUrl] = useState(null);

  const ytPlayerRef = useRef(null);
  const localVideoRef = useRef(null);
  const scrollRef = useRef(null);
  const timeRef = useRef(0);
  const segmentsRef = useRef([]);
  const timersRef = useRef([]);

  // Data mapping
  const rawSegments = useMemo(() => {
    if (transcriptData?.segments?.length) return transcriptData.segments;
    return transcriptData?.transcript ? [{ start: 0, end: 0, text: transcriptData.transcript }] : [];
  }, [transcriptData]);

  const fullText = useMemo(
    () => (transcriptData?.transcript || rawSegments.map((s) => s.text).join(' ')).trim(),
    [transcriptData, rawSegments]
  );
  const words = useMemo(() => countWords(fullText), [fullText]);

  const displaySegments = useMemo(() => reflowSegments(rawSegments, reflow), [rawSegments, reflow]);
  segmentsRef.current = displaySegments;

  const visibleRows = useMemo(() => {
    const indexed = displaySegments.map((seg, index) => ({ seg, index }));
    const q = query.trim().toLowerCase();
    return q ? indexed.filter(({ seg }) => seg.text?.toLowerCase().includes(q)) : indexed;
  }, [displaySegments, query]);

  // YouTube ID Detection (Checked from all sources)
  const youtubeId = useMemo(() => {
    const raw = mediaSource?.url || transcriptData?.sourceUrl || transcriptData?.originalFileName || '';
    return transcriptData?.videoId || getYouTubeId(raw);
  }, [mediaSource, transcriptData]);

  const file = mediaSource?.type === 'file' ? (mediaSource.fileInstance || mediaSource.file) : null;

  // Local file Blob URL
  useEffect(() => {
    if (!file) {
      setFileUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const hasPlayer = Boolean(youtubeId || fileUrl);

  // Title
  const title = useMemo(() => {
    if (transcriptData?.title && !transcriptData.title.startsWith('http')) {
      return truncateFileName(transcriptData.title, 55);
    }
    if (mediaSource?.title && !mediaSource.title.startsWith('http')) {
      return truncateFileName(mediaSource.title, 55);
    }
    if (file) return truncateFileName(file.name, 40);
    if (fullText) {
      const head = fullText.split(/\s+/).slice(0, 7).join(' ');
      return head.charAt(0).toUpperCase() + head.slice(1) + '...';
    }
    return 'Transcript';
  }, [transcriptData, mediaSource, file, fullText]);

  // Time Sync Handler
  const handleTime = useCallback((seconds) => {
    timeRef.current = seconds;
    setActiveIndex(findActiveIndex(segmentsRef.current, seconds));
  }, []);

  useEffect(() => {
    setActiveIndex(findActiveIndex(displaySegments, timeRef.current));
  }, [displaySegments]);

  // =========================================================================
  // OFFICIAL YOUTUBE IFRAME PLAYER ENGINE (Guaranteed Video Playback + Sync)
  // =========================================================================
  useEffect(() => {
    if (!youtubeId) return;

    let intervalId = null;

    const initYouTubePlayer = () => {
      if (!window.YT || !window.YT.Player) return;

      try {
        if (ytPlayerRef.current?.destroy) {
          try { ytPlayerRef.current.destroy(); } catch (_) {}
        }

        ytPlayerRef.current = new window.YT.Player('yt-embedded-stream-player', {
          videoId: youtubeId,
          playerVars: {
            autoplay: 0,
            modestbranding: 1,
            rel: 0,
            enablejsapi: 1,
          },
          events: {
            onStateChange: (event) => {
              if (event.data === window.YT.PlayerState.PLAYING) {
                if (intervalId) clearInterval(intervalId);
                // Poll exact playback time every 200ms
                intervalId = setInterval(() => {
                  if (ytPlayerRef.current?.getCurrentTime) {
                    const sec = ytPlayerRef.current.getCurrentTime();
                    handleTime(sec);
                  }
                }, 200);
              } else {
                if (intervalId) clearInterval(intervalId);
              }
            },
          },
        });
      } catch (err) {
        console.error('YouTube player init error:', err);
      }
    };

    // Load YouTube API script if not present
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
      window.onYouTubeIframeAPIReady = initYouTubePlayer;
    } else {
      initYouTubePlayer();
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (ytPlayerRef.current?.destroy) {
        try { ytPlayerRef.current.destroy(); } catch (_) {}
      }
    };
  }, [youtubeId, handleTime]);

  // =========================================================================
  // CLICK-TO-SEEK (Jumps Video to Exact Second on Line Click)
  // =========================================================================
  const handleSeek = useCallback((seconds) => {
    setFollowing(true);

    // If YouTube Player
    if (ytPlayerRef.current && ytPlayerRef.current.seekTo) {
      ytPlayerRef.current.seekTo(seconds, true);
      ytPlayerRef.current.playVideo();
    }

    // If Local Video File
    if (localVideoRef.current) {
      localVideoRef.current.currentTime = seconds;
      localVideoRef.current.play();
    }
  }, []);

  // Auto-scroll active line to keep in view
  useEffect(() => {
    if (!hasPlayer || !following || activeIndex < 0) return;
    const el = scrollRef.current;
    const row = el?.querySelector(`[data-index="${activeIndex}"]`);
    if (!el || !row) return;
    const top = row.offsetTop - el.clientHeight / 2 + row.clientHeight / 2;
    el.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [activeIndex, following, hasPlayer, reduceMotion]);

  // Export menu dismiss
  useEffect(() => {
    if (!exportOpen) return undefined;
    const onDown = (e) => !e.target.closest?.('[data-export-menu]') && setExportOpen(false);
    const onKey = (e) => e.key === 'Escape' && setExportOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [exportOpen]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  const flash = (setter, on, off, ms) => {
    setter(on);
    timersRef.current.push(setTimeout(() => setter(off), ms));
  };

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(fullText);
      toast.success('Transcript copied');
      flash(setCopiedAll, true, false, 2000);
    } catch {
      toast.error('Copy failed');
    }
  };

  const handleCopyRow = useCallback(async (index, text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
      flash(setCopiedIdx, index, null, 1500);
    } catch {
      toast.error('Copy failed');
    }
  }, []);

  const pauseFollow = () => hasPlayer && setFollowing(false);

  const enter = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
        };

  const language = transcriptData?.language ? String(transcriptData.language).toUpperCase() : null;

  return (
    <div className="w-full text-left font-sans">
      
      {/* 1. TOP HEADER (Exact Screenshot Layout) */}
      <motion.header {...enter(0)} className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {onBack && !isPublicView && (
            <button
              type="button"
              onClick={onBack}
              className="mb-4 inline-flex items-center gap-2 rounded-md text-[13px] text-ink-subtle transition-colors hover:text-ink cursor-pointer"
            >
              <ArrowLeft size={14} weight="bold" />
              {backLabel}
            </button>
          )}

          <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[34px] truncate max-w-[680px]">
            {title}
          </h1>

          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-subtle font-mono">
            {language && <span>{language}</span>}
            <span className="tabular-nums">{words.toLocaleString()} words</span>
            <span className="tabular-nums">{rawSegments.length.toLocaleString()} lines</span>
          </p>
        </div>

        {/* Right Header Buttons: YouTube + Share */}
        <div className="flex items-center gap-2">
          {youtubeId && (
            <a
              href={`https://www.youtube.com/watch?v=${youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={controlBase}
            >
              <YoutubeLogo size={16} weight="fill" className="text-red-500" />
              YouTube
            </a>
          )}
          {transcriptData?._id && (
            <button type="button" onClick={() => setShareOpen(true)} className={controlBase}>
              <ShareNetwork size={15} weight="bold" />
              Share
            </button>
          )}
        </div>
      </motion.header>

      {/* 2. MAIN WORKSPACE (Player on Left, Transcript on Right) */}
      <motion.div
        {...enter(0.08)}
        className={`mt-10 grid grid-cols-1 gap-x-10 gap-y-8 ${hasPlayer ? 'lg:grid-cols-12' : ''} lg:items-start`}
      >
        {/* ========================================================================= */}
        {/* LEFT PANE: OFFICIAL YOUTUBE & LOCAL VIDEO PLAYER                          */}
        {/* ========================================================================= */}
        {hasPlayer && (
          <div className="space-y-3 lg:sticky lg:top-6 lg:col-span-5">
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black border border-line shadow-2xl flex items-center justify-center">
              
              {/* YouTube Native Player */}
              {youtubeId ? (
                <div id="yt-embedded-stream-player" className="h-full w-full" />
              ) : fileUrl ? (
                /* Local Uploaded Video */
                <video
                  ref={localVideoRef}
                  src={fileUrl}
                  onTimeUpdate={() => handleTime(localVideoRef.current?.currentTime || 0)}
                  controls
                  className="h-full w-full object-contain"
                  playsInline
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center text-ink-subtle">
                  <Video size={36} weight="duotone" />
                  <span className="text-[12px] font-mono mt-2">Media player active</span>
                </div>
              )}
            </div>

            <p className="px-1 text-[13px] text-ink-subtle select-none">
              Click any line to jump the video to that moment.
            </p>
          </div>
        )}

        {/* ========================================================================= */}
        {/* RIGHT PANE: INTERACTIVE TRANSCRIPT WITH FULL TEXT / TIMECODES             */}
        {/* ========================================================================= */}
        <div className={hasPlayer ? 'lg:col-span-7' : 'mx-auto w-full max-w-[860px]'}>
          
          {/* Top Control Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* View Mode Toggle: Timecodes vs Full text */}
            <div className="flex items-center rounded-full bg-ink/[0.06] p-1 select-none">
              <button
                type="button"
                onClick={() => setViewMode('timecodes')}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                  viewMode === 'timecodes' ? 'bg-cta text-cta-text shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Timecodes
              </button>
              <button
                type="button"
                onClick={() => setViewMode('fulltext')}
                className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                  viewMode === 'fulltext' ? 'bg-cta text-cta-text shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Full text
              </button>
            </div>

            {/* Reflow Grouping (Available in timecodes mode) */}
            {viewMode === 'timecodes' && (
              <label className="relative flex items-center">
                <span className="sr-only">Group lines</span>
                <TextAlignLeft size={15} className="pointer-events-none absolute left-3.5 text-ink-subtle" />
                <select
                  value={reflow}
                  onChange={(e) => setReflow(Number(e.target.value))}
                  className="h-10 cursor-pointer appearance-none rounded-full bg-ink/[0.06] pl-9 pr-9 text-[13px] font-medium text-ink outline-none transition-colors hover:bg-ink/[0.1] focus-visible:ring-2 focus-visible:ring-ink/30"
                >
                  {REFLOW_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <CaretDown size={11} weight="bold" className="pointer-events-none absolute right-3.5 text-ink-subtle" />
              </label>
            )}

            {/* Search Input */}
            <div className="relative min-w-[170px] flex-1">
              <MagnifyingGlass size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search this transcript"
                className="h-10 w-full rounded-full bg-ink/[0.06] pl-9 pr-4 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:bg-ink/[0.09] focus:bg-ink/[0.09]"
              />
            </div>

            {/* Copy All */}
            <button type="button" onClick={handleCopyAll} className={controlBase}>
              {copiedAll ? <Check size={15} weight="bold" className="text-success" /> : <Copy size={15} />}
              {copiedAll ? 'Copied' : 'Copy all'}
            </button>

            {/* Export Dropdown */}
            <div className="relative" data-export-menu>
              <button
                type="button"
                onClick={() => setExportOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={exportOpen}
                className={controlBase}
              >
                <DownloadSimple size={15} />
                Export
                <CaretDown size={11} weight="bold" className="text-ink-subtle" />
              </button>

              {exportOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-2 w-48 rounded-xl bg-surface border border-line p-1.5 shadow-2xl"
                >
                  {EXPORT_FORMATS.map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setExportOpen(false);
                        onDownload?.(fmt.id);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.08] hover:text-ink cursor-pointer"
                    >
                      .{fmt} subtitles
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Transcript Content Stage */}
          <div className="relative mt-4">
            {viewMode === 'timecodes' ? (
              /* Timecode Segments with Karaoke Sync */
              <div
                ref={scrollRef}
                onWheel={pauseFollow}
                onTouchMove={pauseFollow}
                className="relative h-[min(70vh,640px)] overflow-y-auto rounded-xl pr-2 [scrollbar-width:thin] select-text"
              >
                {visibleRows.length === 0 ? (
                  <p className="py-20 text-center text-[14px] text-ink-subtle font-mono">
                    {query ? <>No lines match &ldquo;{query}&rdquo;.</> : 'This transcript has no text.'}
                  </p>
                ) : (
                  <ul className="py-2 space-y-0.5">
                    {visibleRows.map(({ seg, index }) => (
                      <Row
                        key={`${reflow}-${index}`}
                        seg={seg}
                        index={index}
                        isActive={index === activeIndex}
                        query={query}
                        canSeek={hasPlayer}
                        onSeek={handleSeek}
                        onCopy={handleCopyRow}
                        copied={copiedIdx === index}
                      />
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              /* Full Text Mode */
              <div className="h-[min(70vh,640px)] overflow-y-auto rounded-xl p-4 bg-ink/[0.02] select-text">
                <p className="text-[15px] leading-loose text-ink whitespace-pre-wrap">
                  {fullText}
                </p>
              </div>
            )}

            {/* Follow Playback Button */}
            {hasPlayer && !following && activeIndex >= 0 && viewMode === 'timecodes' && (
              <button
                type="button"
                onClick={() => setFollowing(true)}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-cta px-4 py-2 text-[13px] font-medium text-cta-text shadow-xl transition-all hover:bg-cta/85 active:scale-[0.98] cursor-pointer"
              >
                Follow playback
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Ask AI Panel */}
      <motion.div {...enter(0.16)} className="mt-20">
        <AskAiPanel segments={rawSegments} fullText={fullText} />
      </motion.div>

      {/* Share Modal */}
      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} transcriptId={transcriptData?._id} />
    </div>
  );
}