// File: frontend/src/pages/settings/SettingsPage.jsx

import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  User, 
  EnvelopeSimple, 
  Sparkle, 
  CreditCard, 
  Clock, 
  ShieldCheck, 
  SignOut,
  CalendarBlank,
  FileAudio,
  WarningOctagon,
  ArrowRight
} from '@phosphor-icons/react';

import { useAuth } from '../../contexts/AuthContext';
import { paymentService } from '../../services/payment.service';
import { transcriptService } from '../../services/transcript/transcript.service';

export default function SettingsPage() {
  const { user, logout, checkAuth } = useAuth();
  const navigate = useNavigate();

  const [transcriptCount, setTranscriptCount] = useState(0);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // Fetch real transcript count
  useEffect(() => {
    transcriptService.getTranscriptHistory()
      .then((data) => {
        const list = Array.isArray(data) ? data : data.transcripts || data.data || [];
        setTranscriptCount(list.length);
      })
      .catch(() => setTranscriptCount(0));
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // REAL CANCEL SUBSCRIPTION TRIGGER


  const planKey = user?.subscription?.plan || 'free';
  const isPaidUser = planKey === 'pro_monthly' || planKey === 'pro_yearly'|| planKey === 'payg';
  const isCancelled = user?.subscription?.status === 'cancelled';

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : 'Recent';

  return (
    <div className="w-full max-w-[1040px] mx-auto px-6 py-10 font-sans selection:bg-cta selection:text-cta-text text-left select-none">
      
      {/* 1. TOP BREADCRUMB & HEADER */}
      <div className="mb-8">
        <div className="flex items-center space-x-2 text-[12px] font-mono text-ink-muted mb-1.5">
          <span>Studio</span>
          <span>&rsaquo;</span>
          <span className="text-ink">Account &amp; Settings</span>
        </div>
        <h1 className="text-[32px] font-bold tracking-tight text-ink">Account Settings</h1>
        <p className="text-[14px] text-ink-muted mt-1">
          Manage your personal details, subscription plan, and transcription quota.
        </p>
      </div>

      <div className="space-y-8">
        
        {/* ========================================================================= */}
        {/* SECTION 1: USER PROFILE & STATS                                           */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-surface border border-line p-7 sm:p-8 shadow-sm">
          <h2 className="text-[16px] font-semibold text-ink mb-6">Profile Information</h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-line">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 rounded-2xl bg-cta text-cta-text flex items-center justify-center text-[22px] font-bold uppercase shadow-sm shrink-0">
                {(user?.fullName || user?.email || 'U').charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="text-[18px] font-bold text-ink truncate">{user?.fullName || 'User Account'}</p>
                <p className="text-[13px] text-ink-muted font-mono truncate mt-0.5">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="h-10 px-5 rounded-full border border-red-500/20 bg-red-500/10 text-red-500 hover:bg-red-500/20 text-[13px] font-medium transition-colors flex items-center space-x-2 cursor-pointer self-start sm:self-auto"
            >
              <SignOut size={16} weight="bold" />
              <span>Log out</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
            <div className="p-4 rounded-2xl bg-elevated border border-line">
              <div className="flex items-center space-x-2 text-[12px] font-mono text-ink-muted mb-1">
                <FileAudio size={15} weight="duotone" className="text-blue-500" />
                <span>Total Transcripts Created</span>
              </div>
              <p className="text-[22px] font-bold text-ink tracking-tight font-mono">{transcriptCount}</p>
            </div>

            <div className="p-4 rounded-2xl bg-elevated border border-line">
              <div className="flex items-center space-x-2 text-[12px] font-mono text-ink-muted mb-1">
                <CalendarBlank size={15} weight="duotone" className="text-emerald-500" />
                <span>Member Since</span>
              </div>
              <p className="text-[16px] font-semibold text-ink mt-1">{memberSince}</p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SECTION 2: LIVE QUOTA & SUBSCRIPTION DETAILS                              */}
        {/* ========================================================================= */}
        <section className="rounded-3xl bg-surface border border-line p-7 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-ink">Subscription &amp; Quota</h2>
            <Link
              to="/dashboard/pricing"
              className="text-[13px] font-medium text-blue-500 hover:underline flex items-center space-x-1"
            >
              <span>View all plans</span>
              <ArrowRight size={13} weight="bold" />
            </Link>
          </div>

          {/* Plan Card */}
          <div className="p-6 rounded-2xl bg-ink/[0.04] border border-line space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2.5">
                  <span className="text-[18px] font-bold text-ink capitalize">
                    {planKey.replace('_', ' ')} Plan
                  </span>
                  
                  {isCancelled ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                      Cancelled (Active until cycle end)
                    </span>
                  ) : isPaidUser ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      Active Pro
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-ink/[0.08] text-ink-muted border border-line">
                      Free Tier
                    </span>
                  )}
                </div>

                <p className="text-[13px] text-ink-muted mt-1 font-mono">
                  Gateway: {user?.subscription?.provider ? user.subscription.provider.toUpperCase() : 'Free (Local)'}
                </p>
              </div>

              {/* Upgrade or Switch */}
              <Link
                to="/dashboard/pricing"
                className="h-10 px-5 rounded-full bg-cta text-cta-text hover:opacity-90 text-[13px] font-semibold transition-all inline-flex items-center justify-center space-x-2 shadow-sm self-start sm:self-auto"
              >
                <Sparkle size={15} weight="fill" />
                <span>{isPaidUser ? 'Switch Plan' : 'Upgrade to Pro'}</span>
              </Link>
            </div>

            {/* Live Minutes Quota Bar */}
            <div className="pt-4 border-t border-line space-y-2">
              <div className="flex items-center justify-between text-[13px] font-mono">
                <span className="text-ink-muted">Available Minutes Balance</span>
                <span className="text-ink font-bold text-[16px]">
                  {user?.credits?.remainingMinutes ?? 0}m left
                </span>
              </div>
              
              <div className="w-full h-2 bg-elevated rounded-full overflow-hidden border border-line">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, ((user?.credits?.remainingMinutes || 0) / (user?.credits?.totalMinutes || 600)) * 100)}%`,
                  }}
                />
              </div>

              <p className="text-[11px] font-mono text-ink-subtle">
                Total Allocated: {user?.credits?.totalMinutes || 30} mins • Used: {user?.credits?.usedMinutes || 0} mins
              </p>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}