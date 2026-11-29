// File: frontend/src/contexts/ThemeContext.jsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'app_theme';
const DEFAULT_THEME = 'dark';
// Used for the browser UI colour on mobile (<meta name="theme-color">).
const BROWSER_COLORS = { dark: '#08080a', light: '#f7f6f2' };

const ThemeContext = createContext(null);

const normalize = (value) => (value === 'light' ? 'light' : DEFAULT_THEME);

const readStoredTheme = () => {
  try {
    return normalize(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_THEME; // storage blocked (private mode, etc.)
  }
};

/**
 * Applies the theme to <html> synchronously.
 *
 * Every colour in the app is a CSS variable, so flipping one class repaints the whole
 * page in a single frame. Transitions are switched off for that frame, otherwise each
 * element would fade on its own schedule and the switch would feel slow and uneven.
 */
function applyTheme(theme) {
  const root = document.documentElement;

  const killTransitions = document.createElement('style');
  killTransitions.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(killTransitions);

  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_COLORS[theme]);

  // Force a style recalculation while transitions are off, then restore them.
  void window.getComputedStyle(document.body).opacity;
  setTimeout(() => killTransitions.remove(), 1);
}

export function ThemeProvider({ children }) {
  // The inline script in index.html has already set the class before React mounted,
  // so the DOM is the source of truth. This keeps state and screen from disagreeing.
  const [theme, setThemeState] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : readStoredTheme() === 'light' ? 'light' : 'dark'
  );

  const setTheme = useCallback((next) => {
    const resolved = normalize(next);
    applyTheme(resolved);
    try {
      localStorage.setItem(STORAGE_KEY, resolved);
    } catch {
      /* ignore: the theme still applies for this session */
    }
    setThemeState(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    // Read from the DOM, not from state, so rapid double clicks never use a stale value.
    setTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
  }, [setTheme]);

  // Keep other open tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      const next = normalize(e.newValue);
      applyTheme(next);
      setThemeState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Stable value: consumers only re-render when the theme actually changes.
  const value = useMemo(
    () => ({ theme, isDark: theme === 'dark', setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}