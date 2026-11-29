import { memo } from 'react';
import { Sun, Moon } from '@phosphor-icons/react';

import { useTheme } from '../../contexts/ThemeContext';

/**
 * variant="menu"  -> full-width row for the sidebar profile menu (same look as before)
 * variant="icon"  -> round icon button for Navbar / Login / Landing pages
 */
function ThemeToggle({ variant = 'menu', className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  const actionLabel = isDark ? 'Light mode' : 'Dark mode'; // what a click will switch to
  const Icon = isDark ? Sun : Moon;

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={`Switch to ${actionLabel.toLowerCase()}`}
        title={actionLabel}
        className={`grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${className}`}
      >
        <Icon size={18} weight="regular" aria-hidden="true" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[13px] text-ink-muted transition-colors hover:bg-elevated hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 ${className}`}
    >
      <span className="flex items-center space-x-2.5">
        <Icon size={16} weight="regular" aria-hidden="true" />
        <span>{actionLabel}</span>
      </span>
      <span className="font-mono text-[10px] text-ink-subtle">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  );
}

export default memo(ThemeToggle);