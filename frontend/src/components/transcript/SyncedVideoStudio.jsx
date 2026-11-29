import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowUpRight,
  CaretDown,
  Check,
  Copy,
  DownloadSimple,
  MagnifyingGlass,
  ShareNetwork,
  TextAlignLeft,
  YoutubeLogo,
} from '@phosphor-icons/react';

import MediaPlayer from '../workspace/MediaPlayer';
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

// Wraps search matches in <mark>. Builds React nodes, never injects HTML.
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
  'inline-flex h-10 items-center gap-2 rounded-full bg-ink/[0.06] px-4 text-[13px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30';

// Memoised so a playhead tick only re-renders the two rows whose state changed.
const Row = memo(function Row({ seg, index, isActive, query, canSeek, onSeek, onCopy, copied }) {
  const body = (
    <>
      <span
        className={`w-[64px] shrink-0 pt-[3px] text-[12px] tabular-nums select-none ${
          isActive ? 'text-accent' : 'text-ink-faint group-hover:text-accent'
        }`}
      >
        {formatTimecode(seg.start)}
      </span>
      <span
        className={`flex-1 select-text text-[15px] leading-[1.7] ${isActive ? 'text-ink' : 'text-ink-soft'}`}
      >
        {highlight(seg.text, query)}
      </span>
    </>
  );

  return (
    <li data-index={index}>
      <div
        className={`group flex items-start gap-1 rounded-xl px-3 py-3 transition-colors duration-150 ${
          isActive ? 'bg-ink/[0.06]' : 'hover:bg-ink/[0.035]'
        }`}
      >
        {canSeek ? (
          <button
            type="button"
            onClick={() => onSeek(seg.start)}
            aria-current={isActive ? 'true' : undefined}
            className="flex min-w-0 flex-1 flex-col gap-1 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:flex-row sm:gap-5"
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
          className="shrink-0 rounded-lg p-1.5 text-ink-subtle transition-all hover:bg-ink/[0.08] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          {copied ? <Check size={15} weight="bold" className="text-success" /> : <Copy size={15} />}
        </button>
      </div>
    </li>
  );
});

export default function SyncedVideoStudio({
  transcriptData,
  mediaSource, // what the visitor added: { type: 'url' | 'file', url, fileInstance, title }
  onDownload,
  onBack,
  backLabel = 'Back',
  isPublicView = false,
}) {
  const reduceMotion = useReducedMotion();

  const [reflow, setReflow] = useState(0);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [following, setFollowing] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [fileUrl, setFileUrl] = useState(null);

  const playerRef = useRef(null);
  const scrollRef = useRef(null);
  const timeRef = useRef(0);
  const segmentsRef = useRef([]);
  const timersRef = useRef([]);

  // ---- Data ----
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

  // ---- Playable source: YouTube link, or a local file the visitor just added ----
  const youtubeId = useMemo(
    () => getYouTubeId(mediaSource?.url || transcriptData?.originalFileName || ''),
    [mediaSource, transcriptData]
  );

  const file = mediaSource?.type === 'file' ? mediaSource.fileInstance : null;

  useEffect(() => {
    if (!file) {
      setFileUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setFileUrl(url);
    return () => URL.revokeObjectURL(url); // released when the file changes or the page closes
  }, [file]);

  const playerSource = useMemo(() => {
    if (file && fileUrl) return { kind: 'file', url: fileUrl, isVideo: !!file.type?.startsWith('video/') };
    if (!file && youtubeId) return { kind: 'youtube', videoId: youtubeId };
    return null;
  }, [file, fileUrl, youtubeId]);

  const isAudioFile = playerSource?.kind === 'file' && !playerSource.isVideo;

  // ---- Title ----
  const title = useMemo(() => {
    if (file) return truncateFileName(file.name, 40);
    const name = transcriptData?.originalFileName;
    if (name && !name.startsWith('http')) return truncateFileName(name, 40);
    if (fullText) {
      const head = fullText.split(/\s+/).slice(0, 8).join(' ');
      return head.charAt(0).toUpperCase() + head.slice(1) + '...';
    }
    return 'Transcript';
  }, [file, transcriptData, fullText]);

  // ---- Sync ----
  const handleTime = useCallback((seconds) => {
    timeRef.current = seconds;
    setActiveIndex(findActiveIndex(segmentsRef.current, seconds));
  }, []);

  // Changing the reflow keeps the highlight on the right paragraph.
  useEffect(() => {
    setActiveIndex(findActiveIndex(displaySegments, timeRef.current));
  }, [displaySegments]);

  const handleSeek = useCallback((seconds) => {
    setFollowing(true);
    playerRef.current?.seekTo(seconds);
  }, []);

  // Keep the playing paragraph centred, unless the reader scrolled on their own.
  useEffect(() => {
    if (!playerSource || !following || activeIndex < 0) return;
    const el = scrollRef.current;
    const row = el?.querySelector(`[data-index="${activeIndex}"]`);
    if (!el || !row) return;
    const top = row.offsetTop - el.clientHeight / 2 + row.clientHeight / 2;
    el.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [activeIndex, following, playerSource, reduceMotion]);

  // ---- Export menu: outside click and Escape ----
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

  const hasPlayer = !!playerSource;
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
      {/* Header */}
      <motion.header {...enter(0)} className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {onBack && !isPublicView && (
            <button
              type="button"
              onClick={onBack}
              className="mb-4 inline-flex items-center gap-2 rounded-md text-[13px] text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              <ArrowLeft size={14} weight="bold" aria-hidden="true" />
              {backLabel}
            </button>
          )}
          <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[34px]">{title}</h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-subtle">
            {language && <span>{language}</span>}
            <span className="tabular-nums">{words.toLocaleString()} words</span>
            <span className="tabular-nums">{rawSegments.length.toLocaleString()} lines</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {youtubeId && !file && (
            <a
              href={`https://www.youtube.com/watch?v=${youtubeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={controlBase}
            >
              <YoutubeLogo size={16} weight="fill" aria-hidden="true" className="text-red-500" />
              YouTube
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
          {transcriptData?._id && (
            <button type="button" onClick={() => setShareOpen(true)} className={controlBase}>
              <ShareNetwork size={15} weight="bold" aria-hidden="true" />
              Share
            </button>
          )}
        </div>
      </motion.header>

      {/* Player + transcript */}
      <motion.div
        {...enter(0.08)}
        className={`mt-10 grid grid-cols-1 gap-x-10 gap-y-8 ${hasPlayer ? 'lg:grid-cols-12' : ''} lg:items-start`}
      >
        {hasPlayer && (
          <div className="space-y-3 lg:sticky lg:top-6 lg:col-span-5">
            <MediaPlayer ref={playerRef} source={playerSource} onTime={handleTime} />
            <p className="px-1 text-[13px] text-ink-subtle">
              {isAudioFile
                ? 'Drag the waveform, or click any line to jump to that moment.'
                : 'Click any line to jump the video to that moment.'}
            </p>
          </div>
        )}

        <div className={hasPlayer ? 'lg:col-span-7' : 'mx-auto w-full max-w-[860px]'}>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative flex items-center">
              <span className="sr-only">Group lines</span>
              <TextAlignLeft
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 text-ink-subtle"
              />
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
              <CaretDown
                size={11}
                weight="bold"
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 text-ink-subtle"
              />
            </label>

            <div className="relative min-w-[170px] flex-1">
              <MagnifyingGlass
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search transcript"
                aria-label="Search transcript"
                className="h-10 w-full rounded-full bg-ink/[0.06] pl-9 pr-4 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint hover:bg-ink/[0.09] focus:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-ink/25 [&::-webkit-search-cancel-button]:hidden"
              />
            </div>

            <button type="button" onClick={handleCopyAll} className={controlBase}>
              {copiedAll ? <Check size={15} weight="bold" className="text-success" /> : <Copy size={15} />}
              {copiedAll ? 'Copied' : 'Copy all'}
            </button>

            <div className="relative" data-export-menu>
              <button
                type="button"
                onClick={() => setExportOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={exportOpen}
                className={controlBase}
              >
                <DownloadSimple size={15} aria-hidden="true" />
                Export
                <CaretDown size={11} weight="bold" aria-hidden="true" className="text-ink-subtle" />
              </button>
              {exportOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-2 w-48 rounded-xl bg-popover p-1.5 shadow-pop"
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
                      className="w-full rounded-lg px-3 py-2 text-left text-[13px] text-ink-soft transition-colors hover:bg-ink/[0.08] hover:text-ink focus-visible:bg-ink/[0.08] focus-visible:outline-none"
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {reflow > 0 && (
            <p className="mt-3 px-1 text-[12px] text-ink-subtle">
              Lines are grouped into paragraphs of about {reflow >= 60 ? `${reflow / 60} min` : `${reflow} seconds`}.
              Exports stay in the original timing.
            </p>
          )}

          {/* Transcript */}
          <div className="relative mt-4">
            <div
              ref={scrollRef}
              onWheel={pauseFollow}
              onTouchMove={pauseFollow}
              role="region"
              aria-label="Transcript"
              tabIndex={0}
              className="relative h-[min(70vh,640px)] overflow-y-auto rounded-xl pr-2 [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
            >
              {visibleRows.length === 0 ? (
                <p className="py-20 text-center text-[14px] text-ink-subtle">
                  {query ? <>No lines match &ldquo;{query}&rdquo;.</> : 'This transcript has no text.'}
                </p>
              ) : (
                <ul className="py-2">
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

            {hasPlayer && !following && activeIndex >= 0 && (
              <button
                type="button"
                onClick={() => setFollowing(true)}
                className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-cta px-4 py-2 text-[13px] font-medium text-cta-text shadow-pop transition-all hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
              >
                Follow playback
              </button>
            )}
          </div>

          {!hasPlayer && (
            <p className="mt-3 px-1 text-[12px] text-ink-subtle">
              Playback is not available for this source, so lines are not clickable.
            </p>
          )}
        </div>
      </motion.div>

      {/* Ask AI */}
      <motion.div {...enter(0.16)} className="mt-20">
        <AskAiPanel segments={rawSegments} fullText={fullText} />
      </motion.div>

      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} transcriptId={transcriptData?._id} />
    </div>
  );
}
