import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  X,
  Sparkle,
  GearSix,
  CreditCard,
  ChatCircleText,
  CaretRight,
  SignOut,
  CircleNotch,
} from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import { useDialog } from '../../utils/useDialog';
import { transcriptService } from '../../services/transcript/transcript.service';

const FREE_PLANS = ['starter', 'free', 'personal'];

const menuItem =
  'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[14px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25';

const MENU_LINKS = [
  { to: '/dashboard/settings', label: 'Settings', icon: GearSix },
  { to: '/dashboard/pricing', label: 'Plans & billing', icon: CreditCard },
  { to: '/dashboard/contact', label: 'Contact support', icon: ChatCircleText },
];

function formatMemberSince(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(date);
}

export default function AccountDetailsModal({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const panelRef = useRef(null);
  const [count, setCount] = useState({ status: 'loading', value: 0 });
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useDialog({ isOpen, onClose, panelRef });

  // Real transcript count. Cancelled if the modal closes before the request returns.
  useEffect(() => {
    if (!isOpen) return undefined;

    let cancelled = false;
    setCount({ status: 'loading', value: 0 });

    transcriptService
      .getTranscriptHistory()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data.transcripts || data.data || [];
        setCount({ status: 'ready', value: list.length });
      })
      .catch(() => {
        if (!cancelled) setCount({ status: 'error', value: 0 });
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      onClose();
      navigate('/login');
    } catch {
      toast.error('Could not log out. Please try again.');
      setIsLoggingOut(false);
    }
  };

  const planKey = String(user?.plan?.name ?? user?.plan ?? 'starter').toLowerCase();
  const isFree = FREE_PLANS.includes(planKey);
  const planLabel = isFree ? 'Starter' : planKey.charAt(0).toUpperCase() + planKey.slice(1);
  const initial = (user?.fullName || user?.email || 'U').charAt(0).toUpperCase();

  if (typeof document === 'undefined') return null;

  const backdropMotion = reduceMotion
    ? {}
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } };

  const panelMotion = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, scale: 0.97, y: 10 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.97, y: 6 },
        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
      };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div key="account-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            {...backdropMotion}
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm dark:bg-black/70"
          />

          <motion.div
            {...panelMotion}
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-title"
            tabIndex={-1}
            className="relative z-10 w-full max-w-[460px] rounded-[22px] bg-popover p-7 font-sans shadow-modal outline-none sm:p-8"
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 id="account-title" className="text-[13px] font-medium text-ink-muted">
                Account
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-2 rounded-lg p-2 text-ink-subtle transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>

            {/* Profile */}
            <div className="mt-6 flex items-center gap-4">
              <div
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cta text-[20px] font-semibold text-cta-text"
              >
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[18px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                  {user?.fullName || 'Your account'}
                </p>
                <p className="mt-1 truncate text-[13px] text-ink-muted">{user?.email}</p>
              </div>
            </div>

            {/* Stats: plain text, no boxes */}
            <dl className="mt-8 grid grid-cols-2 gap-6">
              <div>
                <dt className="text-[13px] text-ink-subtle">Transcripts</dt>
                <dd className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
                  {count.status === 'loading' ? (
                    <span className="inline-block h-[26px] w-10 rounded-md bg-ink/[0.07] align-middle motion-safe:animate-pulse" />
                  ) : count.status === 'error' ? (
                    '—'
                  ) : (
                    count.value
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-ink-subtle">Member since</dt>
                <dd className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.03em] text-ink">
                  {formatMemberSince(user?.createdAt)}
                </dd>
              </div>
            </dl>

            {/* Plan */}
           <section className="mt-6 rounded-2xl bg-ink/[0.045] p-5 text-left select-none" aria-label="Current plan">
              
              {/* Plan Header */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-mono uppercase tracking-wider text-ink-muted">
                  Active Subscription
                </span>
                <span className="rounded-full bg-ink/[0.08] px-2.5 py-0.5 text-[11px] font-mono font-semibold uppercase text-ink">
                  {user?.subscription?.plan?.replace('_', ' ') || 'FREE TIER'}
                </span>
              </div>

              {/* Realtime Live Minutes Remaining */}
              <div className="my-3.5">
                <p className="text-[24px] font-semibold tracking-tight text-ink font-mono tabular-nums leading-none">
                  {user?.credits?.remainingMinutes ?? 0}{' '}
                  <span className="text-[13px] font-normal text-ink-muted font-sans">
                    minutes remaining
                  </span>
                </p>
                <p className="text-[12px] text-ink-subtle font-mono mt-1.5">
                  Total Quota: {user?.credits?.totalMinutes || 30}m · Used: {user?.credits?.usedMinutes || 0}m
                </p>
              </div>

              {/* Action Button: Free user sees 'Upgrade', Pro user sees 'Manage / Switch' */}
              {user?.subscription?.plan === 'free' || !user?.subscription?.plan ? (
                <Link
                  to="/dashboard/pricing"
                  onClick={onClose}
                  className="group mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cta text-[14px] font-medium text-cta-text transition-all duration-150 hover:bg-cta/85 active:scale-[0.98]"
                >
                  <Sparkle size={15} weight="fill" aria-hidden="true" />
                  <span>Upgrade to Pro Plan</span>
                  <ArrowRight size={14} weight="bold" />
                </Link>
              ) : (
                <Link
                  to="/dashboard/pricing"
                  onClick={onClose}
                  className="group mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink/[0.07] text-[13px] font-medium text-ink transition-all duration-150 hover:bg-ink/[0.12] active:scale-[0.98]"
                >
                  <span>Manage / Switch Plan</span>
                  <ArrowRight size={14} weight="bold" />
                </Link>
              )}
            </section>

            {/* Links */}
            <nav aria-label="Account" className="mt-6 space-y-0.5">
              {MENU_LINKS.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={`${menuItem} text-ink-soft hover:bg-ink/[0.05] hover:text-ink`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={18} weight="regular" aria-hidden="true" className="text-ink-subtle" />
                    {label}
                  </span>
                  <CaretRight size={13} weight="bold" aria-hidden="true" className="text-ink-faint" />
                </Link>
              ))}

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className={`${menuItem} mt-1 text-danger hover:bg-danger/10 disabled:opacity-60`}
              >
                <span className="flex items-center gap-3">
                  {isLoggingOut ? (
                    <CircleNotch size={18} weight="bold" aria-hidden="true" className="motion-safe:animate-spin" />
                  ) : (
                    <SignOut size={18} weight="regular" aria-hidden="true" />
                  )}
                  {isLoggingOut ? 'Logging out' : 'Log out'}
                </span>
              </button>
            </nav>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}