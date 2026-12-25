import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Infinity as InfinityIcon, Lightning } from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';

// The values are what the rest of the app already uses: "local" (Free) and "groq" (Pro).
const OPTIONS = [
  { value: 'local', title: 'Free', Icon: InfinityIcon, hint: 'Unlimited · No credits' },
  { value: 'groq', title: 'Pro', Icon: Lightning, hint: 'Faster · Uses credits' },
];

const formatMinutes = (n) => (Math.round(n * 10) / 10).toLocaleString();

/**
 * Picks the transcription engine.
 *   provider / setProvider: same props as before ("local" | "groq")
 *   disabled: lock the choice, for example while a transcript is being generated
 *
 * The Pro card reads the user's remaining minutes, so it stays correct without any extra props.
 * Keyboard: Tab to the group, then the arrow keys, Home and End move the selection.
 */
export default function ProviderSelector({ provider, setProvider, disabled = false, className = '' }) {
  const { user } = useAuth();
  const optionRefs = useRef([]);

  // ---- Minutes ----
  const credits = user?.credits;
  const knowsCredits = !!credits;
  const unlimited = knowsCredits && credits.totalMinutes == null;
  const remaining = !knowsCredits
    ? undefined
    : unlimited
      ? null
      : (credits.remainingMinutes ?? Math.max(0, credits.totalMinutes - (credits.usedMinutes || 0)));
  const proBlocked = knowsCredits && !unlimited && Number(remaining) <= 0;

  // A blocked Pro engine must never stay selected.
  useEffect(() => {
    if (proBlocked && provider === 'groq') setProvider('local');
  }, [proBlocked, provider, setProvider]);

  const proHint = proBlocked
    ? 'No minutes left'
    : unlimited
      ? 'Faster · Unlimited minutes'
      : typeof remaining === 'number'
        ? `Faster · ${formatMinutes(remaining)} min left`
        : OPTIONS[1].hint;

  const isDisabled = (value) => disabled || (value === 'groq' && proBlocked);

  // ---- Keyboard (standard radio group behaviour) ----
  const step = (from, direction) => {
    const n = OPTIONS.length;
    for (let i = 1; i <= n; i++) {
      const index = (((from + direction * i) % n) + n) % n;
      if (!isDisabled(OPTIONS[index].value)) return index;
    }
    return from;
  };

  const handleKeyDown = (event) => {
    const current = Math.max(0, OPTIONS.findIndex((o) => o.value === provider));
    let next = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = step(current, 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = step(current, -1);
    else if (event.key === 'Home') next = OPTIONS.findIndex((o) => !isDisabled(o.value));
    else if (event.key === 'End') next = OPTIONS.map((o) => !isDisabled(o.value)).lastIndexOf(true);

    if (next === null || next < 0) return;
    event.preventDefault();
    setProvider(OPTIONS[next].value);
    optionRefs.current[next]?.focus();
  };

  const selectedIndex = OPTIONS.findIndex((o) => o.value === provider);

  return (
    <div className={`font-sans ${className}`}>
      <div
        role="radiogroup"
        aria-label="Transcription engine"
        onKeyDown={handleKeyDown}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {OPTIONS.map(({ value, title, Icon, hint }, index) => {
          const selected = provider === value;
          const blocked = isDisabled(value);
          // Only one option is reachable with Tab: the selected one (or the first, if none is selected).
          const tabbable = selected || (selectedIndex === -1 && index === 0);
          const text = value === 'groq' ? proHint : hint;

          return (
            <button
              key={value}
              ref={(el) => {
                optionRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={blocked || undefined}
              tabIndex={tabbable ? 0 : -1}
              disabled={blocked}
              onClick={() => setProvider(value)}
              className={`group relative flex items-center gap-4 rounded-2xl p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50 ${
                selected
                  ? 'bg-surface shadow-card ring-2 ring-ink'
                  : 'bg-ink/[0.045] hover:bg-ink/[0.07] active:scale-[0.99]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors duration-150 ${
                  selected ? 'bg-cta text-cta-text' : 'bg-ink/[0.07] text-ink-muted group-hover:text-ink'
                }`}
              >
                <Icon size={22} weight={selected ? 'fill' : 'duotone'} />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</span>
                <span className="mt-0.5 block truncate text-[13px] tabular-nums text-ink-subtle">{text}</span>
              </span>

              {/* Radio mark: shape as well as colour, so the state never depends on colour alone */}
              <span
                aria-hidden="true"
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full transition-colors duration-150 ${
                  selected ? 'ring-2 ring-ink' : 'ring-2 ring-ink/25'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full bg-ink transition-transform duration-150 ${
                    selected ? 'scale-100' : 'scale-0'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      {proBlocked && (
        <p className="mt-3 text-[13px] leading-relaxed text-ink-subtle" role="status">
          You have used all your Pro minutes. Keep going with Free, or{' '}
          <Link
            to="/dashboard/pricing"
            className="rounded-sm text-ink-muted underline decoration-ink/30 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
          >
            get more minutes
          </Link>
          .
        </p>
      )}
    </div>
  );
}