import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import Reveal from './Reveal';
import SiteFooter from './SiteFooter';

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

      <SiteFooter user={user} />
    </>
  );
}