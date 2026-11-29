import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { X, Copy, Check, ShareNetwork } from '@phosphor-icons/react';

export default function ShareModal({ isOpen, onClose, transcriptId }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/share/${transcriptId}`;

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success('Share link copied to clipboard', {
      icon: '✅',
      style: { background: '#10b981', color: '#fff', borderRadius: '12px' }
    });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Window (Transcriptly Screenshot 2 Style) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-[500px] rounded-3xl bg-surface border border-line p-7 shadow-2xl z-10 font-sans text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3">
            <h3 className="text-[18px] font-bold text-ink tracking-tight">
              Share Transcription
            </h3>
            <button
              onClick={onClose}
              className="p-1.5 text-ink-muted hover:text-ink hover:bg-elevated rounded-xl transition-colors cursor-pointer"
            >
              <X size={16} weight="bold" />
            </button>
          </div>

          <p className="text-[13px] text-ink-muted leading-relaxed mb-6">
            Anyone with this link can view the video and synced transcript. No account or login required.
          </p>

          {/* Copy Link Input Bar */}
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-elevated border border-line">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="h-10 flex-1 bg-transparent px-3 text-[13px] font-mono text-ink outline-none select-all truncate"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="h-10 px-5 rounded-xl bg-cta text-cta-text hover:opacity-90 text-[13px] font-semibold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm active:scale-[0.98]"
            >
              {copied ? <Check size={15} weight="bold" /> : <Copy size={15} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}