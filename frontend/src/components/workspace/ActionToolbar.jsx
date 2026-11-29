import { useEffect, useState } from 'react';
import { Copy, Check, DownloadSimple, ArrowClockwise, CaretDown, Sparkle, ListNumbers } from '@phosphor-icons/react';

const EXPORT_FORMATS = [
  { id: 'srt', label: '.srt subtitles' },
  { id: 'vtt', label: '.vtt subtitles' },
  { id: 'txt', label: '.txt plain text' },
];

const secondary =
  'inline-flex h-10 items-center gap-2 rounded-full bg-ink/[0.07] px-4 text-[13px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.12] hover:text-ink active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30';

export default function ActionToolbar({ onCopy, isCopied, onDownload, onReset, onAiAction }) {
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the export menu on outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e) => {
      if (!e.target.closest?.('[data-export-menu]')) setMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div
      role="toolbar"
      aria-label="Transcript actions"
      className="flex w-full flex-wrap items-center justify-between gap-4 font-sans"
    >
      {/* AI extensions */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onAiAction('Summarize')} className={secondary}>
          <Sparkle size={15} weight="fill" aria-hidden="true" className="text-accent" />
          Summarize
        </button>
        <button type="button" onClick={() => onAiAction('Generate chapters')} className={secondary}>
          <ListNumbers size={15} weight="bold" aria-hidden="true" className="text-accent" />
          Chapters
        </button>
      </div>

      {/* Copy, export, reset */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onCopy} className={secondary}>
          {isCopied ? (
            <Check size={15} weight="bold" aria-hidden="true" className="text-success" />
          ) : (
            <Copy size={15} aria-hidden="true" />
          )}
          {isCopied ? 'Copied' : 'Copy'}
        </button>

        <div className="relative" data-export-menu>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className={secondary}
          >
            <DownloadSimple size={15} aria-hidden="true" />
            Export
            <CaretDown size={11} weight="bold" aria-hidden="true" className="text-ink-muted" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute bottom-full right-0 z-30 mb-2 w-48 rounded-xl bg-popover p-1.5 shadow-pop sm:bottom-auto sm:top-full sm:mb-0 sm:mt-2"
            >
              {EXPORT_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDownload(fmt.id);
                  }}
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
          onClick={onReset}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-cta px-5 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <ArrowClockwise size={15} weight="bold" aria-hidden="true" />
          New transcript
        </button>
      </div>
    </div>
  );
}