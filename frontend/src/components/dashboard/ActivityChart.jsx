import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const RANGES = [7, 30, 90];
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export default function ActivityChart({ daily, range, onRangeChange }) {
  const reduceMotion = useReducedMotion();
  const [hover, setHover] = useState(null);

  const { max, total, busiest } = useMemo(() => {
    let maxCount = 0;
    let best = null;
    let sum = 0;
    for (const day of daily) {
      sum += day.count;
      if (day.count > maxCount) {
        maxCount = day.count;
        best = day;
      }
    }
    return { max: Math.max(1, maxCount), total: sum, busiest: best };
  }, [daily]);

  const activeDays = daily.filter((d) => d.count > 0);
  const summary =
    total === 0
      ? `No transcripts in the last ${range} days.`
      : `${total} ${total === 1 ? 'transcript' : 'transcripts'} in the last ${range} days. Busiest day: ${shortDate.format(
          busiest.date
        )} (${busiest.count}).`;

  return (
    <section aria-labelledby="activity-title" className="font-sans">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="activity-title" className="text-[20px] font-semibold tracking-[-0.025em] text-ink">
            Activity
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-muted">{summary}</p>
        </div>

        <div role="group" aria-label="Time range" className="flex items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => onRangeChange(r)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25 ${
                range === r ? 'bg-cta font-medium text-cta-text' : 'text-ink-muted hover:bg-ink/[0.07] hover:text-ink'
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-8" onMouseLeave={() => setHover(null)}>
        {/* Screen readers get the day-by-day numbers as text */}
        <ul className="sr-only">
          {activeDays.map((d) => (
            <li key={d.key}>
              {longDate.format(d.date)}: {d.count} {d.count === 1 ? 'transcript' : 'transcripts'}
            </li>
          ))}
        </ul>

        <div aria-hidden="true" className="flex h-44 items-end gap-[3px]">
          {daily.map((day, index) => {
            const isToday = index === daily.length - 1;
            const height = day.count ? `${Math.max(8, (day.count / max) * 100)}%` : '3px';
            return (
              <div
                key={day.key}
                className="flex h-full flex-1 items-end"
                onMouseEnter={() => setHover(index)}
              >
                <motion.div
                  initial={reduceMotion ? false : { height: 0 }}
                  animate={{ height }}
                  transition={reduceMotion ? { duration: 0 } : { duration: 0.5, delay: Math.min(index * 0.01, 0.4), ease: [0.22, 1, 0.36, 1] }}
                  className={`w-full rounded-t-[3px] transition-colors duration-150 ${
                    day.count
                      ? isToday
                        ? 'bg-accent'
                        : hover === index
                          ? 'bg-ink'
                          : 'bg-ink/65'
                      : 'bg-ink/[0.08]'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {hover !== null && daily[hover] && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-popover px-3 py-2 text-center shadow-pop"
            style={{ left: `${((hover + 0.5) / daily.length) * 100}%` }}
          >
            <p className="whitespace-nowrap text-[12px] text-ink-subtle">{longDate.format(daily[hover].date)}</p>
            <p className="text-[14px] font-semibold tabular-nums text-ink">
              {daily[hover].count} {daily[hover].count === 1 ? 'transcript' : 'transcripts'}
            </p>
          </div>
        )}

        <div aria-hidden="true" className="mt-3 flex justify-between text-[12px] tabular-nums text-ink-faint">
          <span>{shortDate.format(daily[0].date)}</span>
          <span>{shortDate.format(daily[Math.floor(daily.length / 2)].date)}</span>
          <span>Today</span>
        </div>
      </div>
    </section>
  );
}