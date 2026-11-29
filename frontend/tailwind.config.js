/** @type {import('tailwindcss').Config} */

// "rgb(var(--x) / <alpha-value>)" is what makes classes like bg-ink/10 and ring-ink/25 work.
const token = (name) => `rgb(var(${name}) / <alpha-value>)`;

export default {
  darkMode: 'class', // the ThemeProvider toggles the "dark" class on <html>
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // If your current config already has fontFamily etc., keep those and only
      // replace the "colors" and "boxShadow" blocks below.
      colors: {
        canvas: token('--bg-canvas'),
        surface: token('--bg-surface'),
        elevated: token('--bg-elevated'),
        popover: token('--bg-popover'),
        line: token('--border-subtle'),

        ink: {
          DEFAULT: token('--text-primary'),
          soft: token('--text-soft'),
          muted: token('--text-secondary'),
          subtle: token('--text-subtle'),
          faint: token('--text-faint'),
        },

        cta: {
          DEFAULT: token('--btn-primary-bg'),
          text: token('--btn-primary-text'),
        },

        accent: token('--accent'),
        danger: { DEFAULT: token('--danger'), solid: token('--danger-solid') },
        success: token('--success'),
        warning: token('--warning'),
      },
      boxShadow: {
        pop: 'var(--shadow-pop)',
        modal: 'var(--shadow-modal)',
        card: 'var(--shadow-card)',
      },
    },
  },
  plugins: [],
};