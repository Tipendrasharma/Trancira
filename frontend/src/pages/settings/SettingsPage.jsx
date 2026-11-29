import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { 
  User, 
  Mail, 
  ShieldCheck, 
  KeyRound, 
  Clock, 
  RefreshCw, 
  LogOut, 
  CheckCircle2, 
  Cpu
} from 'lucide-react';

import { useAuth } from '../../contexts/AuthContext';

export default function SettingsPage() {
  const { user, checkAuth, logout } = useAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();

  // Re-fetch current user data from GET /api/auth/me
  const handleRefreshUser = async () => {
    setIsRefreshing(true);
    try {
      await checkAuth();
      toast.success('Account data refreshed');
    } catch {
      toast.error('Failed to sync session data');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      toast.success('Signed out successfully');
      navigate('/login');
    } catch {
      toast.error('Error signing out');
    }
  };

  // Format joined date
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active Member';

  return (
    <div className="w-full max-w-[800px] mx-auto px-6 py-10 selection:bg-white selection:text-zinc-950 font-sans">
      
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-white">Account Settings</h1>
          <p className="text-[14px] text-zinc-400 mt-1">
            Manage your personal profile, credentials, and session security
          </p>
        </div>

        <button
          onClick={handleRefreshUser}
          disabled={isRefreshing}
          className="h-9 px-3.5 rounded-xl border border-zinc-800 hover:border-zinc-700 bg-[#121215] text-zinc-300 hover:text-white text-[12px] font-medium transition-all flex items-center space-x-2 cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Sync Session</span>
        </button>
      </div>

      <div className="space-y-6">
        
        {/* Profile Card */}
        <div className="bg-[#121215] border border-zinc-800/80 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/60">
            <div className="flex items-center space-x-4">
              {/* User Avatar Initial */}
              <div className="h-14 w-14 rounded-2xl bg-[#18181b] border border-zinc-700/80 flex items-center justify-center text-[20px] font-bold text-white uppercase shadow-inner">
                {user?.fullName?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </div>

              <div>
                <div className="flex items-center space-x-2.5">
                  <h2 className="text-[17px] font-bold text-white">
                    {user?.fullName || 'Authenticated User'}
                  </h2>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-950/40 border border-emerald-800/40 text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Active</span>
                  </span>
                </div>
                <p className="text-[13px] text-zinc-400 font-mono mt-0.5">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* User Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
            <div className="bg-[#18181b]/50 border border-zinc-800/50 rounded-xl p-4">
              <div className="flex items-center space-x-2 text-[12px] text-zinc-400 mb-1">
                <User className="h-3.5 w-3.5" />
                <span>Full Name</span>
              </div>
              <p className="text-[14px] font-medium text-white">{user?.fullName || 'Not specified'}</p>
            </div>

            <div className="bg-[#18181b]/50 border border-zinc-800/50 rounded-xl p-4">
              <div className="flex items-center space-x-2 text-[12px] text-zinc-400 mb-1">
                <Mail className="h-3.5 w-3.5" />
                <span>Registered Email</span>
              </div>
              <p className="text-[14px] font-medium text-white truncate">{user?.email}</p>
            </div>

            <div className="bg-[#18181b]/50 border border-zinc-800/50 rounded-xl p-4">
              <div className="flex items-center space-x-2 text-[12px] text-zinc-400 mb-1">
                <Clock className="h-3.5 w-3.5" />
                <span>Member Since</span>
              </div>
              <p className="text-[14px] font-medium text-white">{joinedDate}</p>
            </div>

            <div className="bg-[#18181b]/50 border border-zinc-800/50 rounded-xl p-4">
              <div className="flex items-center space-x-2 text-[12px] text-zinc-400 mb-1">
                <Cpu className="h-3.5 w-3.5" />
                <span>Engine Access</span>
              </div>
              <p className="text-[14px] font-medium text-white">Full AI Transcription Access</p>
            </div>
          </div>
        </div>

        {/* Security & Authentication Protocol Card */}
        <div className="bg-[#121215] border border-zinc-800/80 rounded-2xl p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="h-9 w-9 rounded-xl bg-[#18181b] border border-zinc-800 flex items-center justify-center text-blue-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15px] font-semibold text-white">Session Security</h3>
              <p className="text-[12px] text-zinc-400">Current authentication protocol</p>
            </div>
          </div>

          <div className="space-y-3 text-[13px] text-zinc-300">
            <div className="flex items-center justify-between py-2.5 border-b border-zinc-800/50">
              <span className="text-zinc-400">Cookie Protocol</span>
              <span className="font-mono text-[12px] text-emerald-400 bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-900/30">
                HTTP-Only (Strict)
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5 border-b border-zinc-800/50">
              <span className="text-zinc-400">Client Token Storage</span>
              <span className="font-mono text-[12px] text-zinc-400">
                Disabled (Protected against XSS)
              </span>
            </div>

            <div className="flex items-center justify-between py-2.5">
              <span className="text-zinc-400">Refresh Token Rotation</span>
              <span className="font-mono text-[12px] text-emerald-400">
                Enabled via /api/auth/refresh
              </span>
            </div>
          </div>
        </div>

        {/* Sign Out Card */}
        <div className="bg-[#121215] border border-zinc-800/80 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-white">Session Termination</h3>
            <p className="text-[12px] text-zinc-400 mt-0.5">
              Securely invalidate your session cookies across this browser.
            </p>
          </div>

          <button
            onClick={handleSignOut}
            className="h-10 px-5 rounded-full border border-red-900/40 hover:border-red-800/80 bg-red-950/20 hover:bg-red-950/40 text-red-400 text-[13px] font-medium transition-all flex items-center justify-center space-x-2 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>

      </div>
    </div>
  );
}