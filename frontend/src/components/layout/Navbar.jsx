import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, List, Waveform, X } from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from '../ui/ThemeToggle';
import BrandLogo from '../ui/BrandLogo';

const NAV_LINKS = [
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Contact', to: '/contact' },
];

const linkClass =
  'rounded-md px-1 text-[14px] text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

function NavItem({ item, onClick, className = linkClass }) {
  return item.to ? (
    <Link to={item.to} onClick={onClick} className={className}>
      {item.label}
    </Link>
  ) : (
    <a href={item.href} onClick={onClick} className={className}>
      {item.label}
    </a>
  );
}

export default function LandingNavbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Slightly stronger surface once the page has scrolled.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const primaryTo = user ? '/dashboard' : '/register';
  const primaryLabel = user ? 'Open Studio' : 'Get started';
  const close = () => setOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 font-sans">
      <div
        className={`mx-auto flex h-14 max-w-[1080px] items-center justify-between rounded-full px-4 backdrop-blur-xl transition-colors duration-200 sm:px-5 ${
          scrolled ? 'bg-surface/85 shadow-card' : 'bg-surface/60 shadow-card'
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
        >
{/* Trancira Neural Waveform Logo */}
<svg
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 96 96"
  width="28"
  height="28"
  fill="none"
  className="h-7 w-7 shrink-0"
>
  <defs>
    <linearGradient id="trancira_brand_grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#2563EB" />
      <stop offset="100%" stopColor="#4F46E5" />
    </linearGradient>
  </defs>
  {/* Bar of the T */}
  <rect x="0" y="0" width="96" height="16" rx="8" fill="url(#trancira_brand_grad)" />
  {/* Central Neural Pillar */}
  <rect x="40" y="0" width="16" height="96" rx="8" fill="url(#trancira_brand_grad)" />
  {/* Left Resonant Wave */}
  <rect x="0" y="24" width="16" height="48" rx="8" fill="url(#trancira_brand_grad)" />
  {/* Right Resonant Wave */}
  <rect x="80" y="24" width="16" height="48" rx="8" fill="url(#trancira_brand_grad)" />
  {/* Left Speech Node */}
  <circle cx="8" cy="88" r="4" fill="url(#trancira_brand_grad)" />
  {/* Right Speech Node */}
  <circle cx="88" cy="88" r="4" fill="url(#trancira_brand_grad)" />
</svg>

{/* Trancira Brand Name */}
<span className="text-[17px] font-bold tracking-tight text-ink">
  Trancira
</span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <NavItem key={item.label} item={item} />
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle variant="icon" />
          {!user && (
            <Link
              to="/login"
              className="rounded-full px-3 py-1.5 text-[14px] text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
            >
              Sign in
            </Link>
          )}
          <Link
            to={primaryTo}
            className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-[13px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            {primaryLabel}
            <ArrowRight
              size={13}
              weight="bold"
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle variant="icon" />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
          >
            {open ? <X size={18} weight="bold" aria-hidden="true" /> : <List size={18} weight="bold" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-menu"
          className="mx-auto mt-2 max-w-[1080px] rounded-3xl bg-surface p-3 shadow-pop md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col">
            {NAV_LINKS.map((item) => (
              <NavItem
                key={item.label}
                item={item}
                onClick={close}
                className="rounded-xl px-3 py-3 text-[15px] text-ink-soft transition-colors hover:bg-ink/[0.05] hover:text-ink"
              />
            ))}
          </nav>
          <div className="mt-2 flex flex-col gap-2 p-1">
            {!user && (
              <Link
                to="/login"
                onClick={close}
                className="flex h-11 items-center justify-center rounded-full bg-ink/[0.07] text-[14px] font-medium text-ink"
              >
                Sign in
              </Link>
            )}
            <Link
              to={primaryTo}
              onClick={close}
              className="flex h-11 items-center justify-center rounded-full bg-cta text-[14px] font-medium text-cta-text"
            >
              {primaryLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}