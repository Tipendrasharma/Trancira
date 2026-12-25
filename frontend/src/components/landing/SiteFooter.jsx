import { Link } from 'react-router-dom';
import { ArrowUp, Waveform, XLogo } from '@phosphor-icons/react';

const BRAND = 'Trancira';
const TAGLINE = 'Turn any video or audio into accurate, searchable transcripts.';
const X_HANDLE = 'Sharmatipendra_';
const X_PROFILE_URL = `https://x.com/${X_HANDLE}`;

const linkClass =
  'rounded-sm text-[13.5px] text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

// Sirf wahi links jo app me sach me maujood hain. Legal links /privacy aur /terms ke sections par jaate hain.
function getColumns(user) {
  return [
    {
      title: 'Product',
      links: [
        { label: 'Pricing', to: '/pricing' },
        user
          ? { label: 'Open Studio', to: '/dashboard' }
          : { label: 'Create a free account', to: '/register' },
        ...(user ? [] : [{ label: 'Sign in', to: '/login' }]),
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy Policy', to: '/privacy' },
        { label: 'Terms of Service', to: '/terms' },
        { label: 'Refunds & cancellation', to: '/terms#refunds' },
        { label: 'Acceptable use', to: '/terms#acceptable-use' },
        { label: 'Copyright notices', to: '/terms#copyright' },
      ],
    },
    {
      title: 'Trust',
      links: [
        { label: 'Security', to: '/privacy#security' },
        { label: 'Your data & rights', to: '/privacy#rights' },
        { label: 'Cookies', to: '/privacy#cookies' },
      ],
    },
    {
      title: 'Support',
      links: [
        { label: 'Contact us', to: '/contact' },
        { label: `@${X_HANDLE}`, href: X_PROFILE_URL, icon: XLogo },
      ],
    },
  ];
}

function FooterLink({ link }) {
  if (link.href) {
    const Icon = link.icon;
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 ${linkClass}`}
      >
        {Icon && <Icon size={13} weight="fill" aria-hidden="true" />}
        {link.label}
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }
  return (
    <Link to={link.to} className={linkClass}>
      {link.label}
    </Link>
  );
}

export default function SiteFooter({ user = null }) {
  const columns = getColumns(user);

  const backToTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <footer className="border-t border-ink/10 px-6 pb-10 pt-16 font-sans">
      <div className="mx-auto max-w-[1080px]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-4 lg:grid-cols-[1.7fr_repeat(4,1fr)]">
          {/* Brand */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
              aria-label={`${BRAND} home`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-cta-text">
                <Waveform size={17} weight="bold" aria-hidden="true" />
              </span>
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-ink">{BRAND}</span>
            </Link>
            <p className="mt-4 max-w-[260px] text-[13.5px] leading-[1.65] text-ink-muted">{TAGLINE}</p>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <nav key={col.title} aria-labelledby={`footer-${col.title}`}>
              <h3 id={`footer-${col.title}`} className="text-[13px] font-medium text-ink">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col-reverse items-center justify-between gap-4 border-t border-ink/10 pt-6 text-[13px] sm:flex-row">
          <p className="text-ink-faint">
            &copy; {new Date().getFullYear()} {BRAND}. All rights reserved.
          </p>
          <button
            type="button"
            onClick={backToTop}
            className="group inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-ink-subtle transition-colors hover:bg-ink/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
          >
            Back to top
            <ArrowUp
              size={13}
              weight="bold"
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:-translate-y-0.5"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}