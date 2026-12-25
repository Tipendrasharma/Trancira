// File: frontend/src/components/ui/UserAvatar.jsx

import { useState, useMemo } from 'react';

// ChatGPT/Claude style pastel color palette
const PASTEL_COLORS = [
  'bg-[#d9779b] text-white', // ChatGPT signature rose-pink (Screenshot 2 jaisa)
  'bg-[#7c3aed] text-white', // Violet
  'bg-[#2563eb] text-white', // Electric Blue
  'bg-[#059669] text-white', // Emerald
  'bg-[#d97706] text-white', // Amber
  'bg-[#4f46e5] text-white', // Indigo
];

// Helper: Generates 2-letter Initials like ChatGPT (e.g. "Tipendra Sharma" -> "TS", "tipendra" -> "TI")
function getInitials(name = '', email = '') {
  const cleanName = (name || '').trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  const cleanEmail = (email || '').split('@')[0];
  return (cleanEmail.slice(0, 2) || 'US').toUpperCase();
}

// Consistent color picker based on user's name
function getColorByName(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % PASTEL_COLORS.length;
  return PASTEL_COLORS[index];
}

export default function UserAvatar({ user, size = 'md', className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);

  const avatarUrl = user?.avatar || user?.picture || null;
  const initials = useMemo(() => getInitials(user?.fullName, user?.email), [user]);
  const colorClass = useMemo(() => getColorByName(user?.email || user?.fullName || 'user'), [user]);

  // Size mapping
  const sizeClasses = {
    sm: 'h-8 w-8 text-[12px]',
    md: 'h-9 w-9 text-[13px]',
    lg: 'h-14 w-14 text-[20px]',
  }[size] || 'h-9 w-9 text-[13px]';

  // 1. Agar Google se asli photo mili hai aur load ho gayi hai -> Show Real Photo
  if (avatarUrl && !imageFailed) {
    return (
      <div className={`relative shrink-0 rounded-full overflow-hidden border border-zinc-700/60 shadow-sm ${sizeClasses} ${className}`}>
        <img
          src={avatarUrl}
          alt={user?.fullName || 'Avatar'}
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // 2. Agar Normal Email hai ya photo nahi hai -> Show ChatGPT/Claude Style Pastel 2-Letter Badge
  return (
    <div
      className={`relative shrink-0 rounded-full flex items-center justify-center font-bold tracking-tight shadow-sm select-none ${sizeClasses} ${colorClass} ${className}`}
      title={user?.fullName || user?.email}
    >
      <span>{initials}</span>
    </div>
  );
}