import { Link } from 'react-router-dom';
import { ArrowRight, Waveform, XLogo } from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import Reveal from './Reveal';

const X_HANDLE = 'Sharmatipendra_';
const X_PROFILE_URL = `https://x.com/${X_HANDLE}`;

const footerLink =
  'rounded-sm text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

export default function ConversionSection() {
  const { user } = useAuth();

  return (
    <>
      <section className="px-6 py-28 text-center font-sans">
        <Reveal className="mx-auto max-w-[680px]">
          <h2 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] text-ink sm:text-[52px]">
            Try it with your own video.
          </h2>
          <p className="mx-auto mt-5 max-w-[480px] text-[16px] leading-[1.65] text-ink-muted">
            The free plan includes up to 30 minutes of audio or video per month. No credit card required.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-cta px-8 text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas sm:w-auto"
            >
              {user ? 'Open Studio' : 'Create a free account'}
              <ArrowRight
                size={15}
                weight="bold"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-ink/[0.07] px-7 text-[14px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.12] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 sm:w-auto"
            >
              View plans
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="px-6 pb-12 pt-6 font-sans text-[13px]">
        <div className="mx-auto flex max-w-[1080px] flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-cta text-cta-text">
              <Waveform size={14} weight="bold" aria-hidden="true" />
            </span>
            <span className="font-medium text-ink-soft">Audio Intel</span>
            <span className="text-ink-faint">&copy; {new Date().getFullYear()}</span>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3">
            <Link to="/pricing" className={footerLink}>
              Pricing
            </Link>
            <Link to="/contact" className={footerLink}>
              Contact
            </Link>
            {!user && (
              <Link to="/login" className={footerLink}>
                Sign in
              </Link>
            )}
            <a
              href={X_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-1.5 ${footerLink}`}
            >
              <XLogo size={13} weight="fill" aria-hidden="true" />@{X_HANDLE}
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}