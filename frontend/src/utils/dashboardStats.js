// File: frontend/src/utils/dashboardStats.js

import { countWords } from './transcript';
import { classifySource } from './transcriptMeta';

export const SOURCE_LABELS = {
  youtube: 'YouTube',
  links: 'Other links',
  'audio-file': 'Audio uploads',
  'video-file': 'Video uploads',
  other: 'Other',
};

const LANGUAGE_LABELS = { hi: 'Hindi', en: 'English', auto: 'Auto-detect' };
const NAME_TO_CODE = { hindi: 'hi', english: 'en' };

export const normalizeLanguage = (value) => {
  const text = String(value || '').trim().toLowerCase();
  return NAME_TO_CODE[text] || text;
};

export const languageLabel = (value) => {
  if (!value) return 'Not recorded';
  const key = normalizeLanguage(value);
  if (LANGUAGE_LABELS[key]) return LANGUAGE_LABELS[key];
  const text = String(value).trim();
  return text.length > 3 ? text.charAt(0).toUpperCase() + text.slice(1) : text.toUpperCase();
};

const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Realtime Duration Resolver (in Seconds)
export const getDurationSeconds = (item) => {
  const stored = Number(item?.duration ?? item?.durationSeconds);
  if (Number.isFinite(stored) && stored > 0) return stored;

  const segments = item?.segments;
  if (Array.isArray(segments) && segments.length > 0) {
    let end = 0;
    for (const seg of segments) {
      const value = Number(seg?.end ?? seg?.start);
      if (Number.isFinite(value) && value > end) end = value;
    }
    if (end > 0) return end;
  }

  // Estimated from words (140 wpm) for legacy records
  const words = countWords(item?.transcript || '');
  if (words > 0) {
    return Math.round((words / 140) * 60);
  }

  return 60;
};

export function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.round(seconds));
  if (total === 0) return '0m';
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) {
    return `${h}h ${m}m`;
  }
  return `${m}m`;
}

export const STATUS_LABELS = { completed: 'Completed', processing: 'Processing', failed: 'Failed' };

export const getFailureReason = (item) => {
  const reason = item?.failureReason;
  if (!reason) return '';
  return typeof reason === 'string' ? reason : reason.message || '';
};

// =============================================================================
// COMPUTE STATS: Audio vs Video Distinct Words & Bracket Durations
// =============================================================================
export function computeStats(allItems = [], now = new Date()) {
  const jobs = { completed: 0, processing: 0, failed: 0, unknown: 0 };
  for (const item of allItems) {
    const key = item.status in STATUS_LABELS ? item.status : 'unknown';
    jobs[key] += 1;
  }
  const items = allItems.filter((item) => !item.status || item.status === 'completed');

  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let thisMonth = 0;
  let thisMonthSeconds = 0;

  let last7 = 0;
  let last7Seconds = 0;

  let totalWords = 0;
  let totalSeconds = 0;

  // Separate Audio vs Video metrics
  let audioWords = 0;
  let audioSeconds = 0;
  let audioCount = 0;

  let videoWords = 0;
  let videoSeconds = 0;
  let videoCount = 0;

  const sources = {};
  const languages = {};

  for (const item of items) {
    const itemWords = countWords(item.transcript || '');
    const duration = getDurationSeconds(item);

    totalWords += itemWords;
    totalSeconds += duration;

    // Check if item is an audio-only upload
    const isAudio = item.source === 'audio-file';

    if (isAudio) {
      audioWords += itemWords;
      audioSeconds += duration;
      audioCount += 1;
    } else {
      videoWords += itemWords;
      videoSeconds += duration;
      videoCount += 1;
    }

    const created = new Date(item.createdAt);
    if (!Number.isNaN(created.getTime())) {
      if (created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth()) {
        thisMonth += 1;
        thisMonthSeconds += duration;
      }
      if (created.getTime() >= weekAgo) {
        last7 += 1;
        last7Seconds += duration;
      }
    }

    const source = classifySource(item);
    sources[source] = (sources[source] || 0) + 1;

    const lang = normalizeLanguage(item.language);
    languages[lang] = (languages[lang] || 0) + 1;
  }

  const sourceRows = Object.entries(sources)
    .map(([key, count]) => ({ key, label: SOURCE_LABELS[key] || key, count }))
    .sort((a, b) => b.count - a.count);

  const languageRows = Object.entries(languages)
    .map(([key, count]) => ({ key: key || 'none', label: languageLabel(key), count }))
    .sort((a, b) => b.count - a.count);

  const recent = [...allItems]
    .filter((i) => !Number.isNaN(new Date(i.createdAt).getTime()))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const jobRows = ['completed', 'processing', 'failed']
    .map((key) => ({ key, label: STATUS_LABELS[key], count: jobs[key] }))
    .filter((row) => row.count > 0);

  return {
    jobs,
    jobRows,
    total: items.length,
    totalDuration: formatDuration(totalSeconds),
    
    thisMonth,
    thisMonthDuration: formatDuration(thisMonthSeconds),
    
    last7,
    last7Duration: formatDuration(last7Seconds),

    words: totalWords,
    totalSeconds,

    // Audio-specific words & duration
    audioWords,
    audioDuration: formatDuration(audioSeconds),
    audioCount,

    // Video/Links words & duration
    videoWords,
    videoDuration: formatDuration(videoSeconds),
    videoCount,

    sourceRows,
    languageRows,
    recent,
  };
}

export function buildDaily(allItems = [], days = 30, now = new Date()) {
  const items = allItems.filter((item) => !item.status || item.status === 'completed');
  const counts = {};
  for (const item of items) {
    const created = new Date(item.createdAt);
    if (Number.isNaN(created.getTime())) continue;
    const key = dayKey(created);
    counts[key] = (counts[key] || 0) + 1;
  }

  const buckets = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = dayKey(date);
    buckets.push({ key, date, count: counts[key] || 0 });
  }
  return buckets;
}