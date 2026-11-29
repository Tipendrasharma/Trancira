import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Seconds -> MM:SS (or H:MM:SS for long recordings)
const formatTimecode = (seconds = 0) => {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = m.toString().padStart(2, '0');
  const ss = s.toString().padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

// Soft fade at the top and bottom edges instead of a border.
const edgeFade = 'linear-gradient(to bottom, transparent 0, black 28px, black calc(100% - 28px), transparent 100%)';

export default function TranscriptStream({ segments = [], isStreaming = true }) {
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef(null);
  const stickToBottomRef = useRef(true);

  // Only follow the stream while the reader is at the bottom. Scrolling up pauses it.
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
  };

  useEffect(() => {
    if (!isStreaming || !stickToBottomRef.current) return;
    const el = scrollRef.current;
    // Scroll the container itself, not the whole page.
    el?.scrollTo({ top: el.scrollHeight, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [segments, isStreaming, reduceMotion]);

  return (
    <section className="font-sans text-left" aria-label="Live transcript">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        role="log"
        aria-live="off"
        tabIndex={0}
        className="h-[min(68vh,520px)] select-text overflow-y-auto rounded-xl py-6 pr-2 [scrollbar-width:thin] [scrollbar-color:rgb(var(--text-primary)/0.18)_transparent] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
        style={{ maskImage: edgeFade, WebkitMaskImage: edgeFade }}
      >
        {segments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-ink-subtle motion-safe:animate-pulse"
                  style={{ animationDelay: `${i * 180}ms` }}
                />
              ))}
            </div>
            <p className="text-[14px] text-ink-subtle">Warming up the speech model</p>
          </div>
        ) : (
          <ul>
            {segments.map((seg, idx) => {
              const isLatest = idx === segments.length - 1 && isStreaming;

              return (
                <motion.li
                  key={idx}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex flex-col gap-1 rounded-xl px-3 py-3 transition-colors duration-200 sm:flex-row sm:gap-6 ${
                    isLatest ? 'bg-ink/[0.045]' : ''
                  }`}
                >
                  <span
                    className={`w-[64px] shrink-0 pt-[3px] text-[12px] tabular-nums select-none ${
                      isLatest ? 'text-accent' : 'text-ink-faint'
                    }`}
                  >
                    {formatTimecode(seg.start)}
                  </span>

                  <p
                    className={`flex-1 text-[15px] leading-[1.7] transition-colors duration-200 ${
                      isLatest ? 'text-ink' : 'text-ink-soft'
                    }`}
                  >
                    {seg.text}
                    {isLatest && (
                      <span
                        aria-hidden="true"
                        className="ml-1.5 inline-block h-[15px] w-[2px] translate-y-[2px] bg-accent motion-safe:animate-pulse"
                      />
                    )}
                  </p>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}