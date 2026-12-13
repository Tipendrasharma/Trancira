import { motion, useReducedMotion } from 'framer-motion';

export default function BreakdownList({ title, rows, emptyText = 'Nothing to show yet.' }) {
  const reduceMotion = useReducedMotion();
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <section className="font-sans">
      <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-ink">{title}</h2>

      {total === 0 ? (
        <p className="mt-4 text-[14px] text-ink-subtle">{emptyText}</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {rows.map((row) => {
            const percent = Math.round((row.count / total) * 100);
            return (
              <li key={row.key}>
                <div className="flex items-baseline justify-between gap-4 text-[14px]">
                  <span className="text-ink-soft">{row.label}</span>
                  <span className="tabular-nums text-ink-subtle">
                    <span className="font-medium text-ink">{row.count}</span> · {percent}%
                  </span>
                </div>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/[0.07]"
                  role="img"
                  aria-label={`${row.label}: ${row.count} of ${total}, ${percent}%`}
                >
                  <motion.div
                    className="h-full rounded-full bg-ink/60"
                    initial={reduceMotion ? false : { width: 0 }}
                    animate={{ width: `${percent}%` }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}