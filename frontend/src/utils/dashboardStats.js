import { countWords } from './transcript';
import { classifySource } from './transcriptMeta';

export const SOURCE_LABELS = {
  youtube: 'YouTube',
  links: 'Other links',
  'audio-file': 'Audio uploads',
  'video-file': 'Video uploads',
  other: 'Other',
};

// The API stores full names ("English"); the app's selector uses codes ("hi"). Both map to one key.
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
  // Any other value is shown as stored: names are capitalised, short codes upper-cased.
  return text.length > 3 ? text.charAt(0).toUpperCase() + text.slice(1) : text.toUpperCase();
};

const dayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Length in seconds: the stored durationSeconds, else the last segment timecode. null when neither exists.
export const getDurationSeconds = (item) => {
  const stored = Number(item?.durationSeconds);
  if (Number.isFinite(stored) && stored > 0) return stored;

  const segments = item?.segments;
  if (!Array.isArray(segments) || segments.length === 0) return null;
  let end = 0;
  for (const seg of segments) {
    const value = Number(seg?.end ?? seg?.start);
    if (Number.isFinite(value) && value > end) end = value;
  }
  return end > 0 ? end : null;
};

export function formatDuration(seconds) {
  const total = Math.round(seconds);
  if (total < 60) return `${total}s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const STATUS_LABELS = { completed: 'Completed', processing: 'Processing', failed: 'Failed' };

// Reads a failure reason whether the API sends a string or an object with a message.
export const getFailureReason = (item) => {
  const reason = item?.failureReason;
  if (!reason) return '';
  return typeof reason === 'string' ? reason : reason.message || '';
};

export function computeStats(allItems = [], now = new Date()) {
  // Job counts use every record. Everything else counts finished transcripts only.
  const jobs = { completed: 0, processing: 0, failed: 0, unknown: 0 };
  for (const item of allItems) {
    const key = item.status in STATUS_LABELS ? item.status : 'unknown';
    jobs[key] += 1;
  }
  const items = allItems.filter((item) => !item.status || item.status === 'completed');

  const weekAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  let thisMonth = 0;
  let last7 = 0;
  let words = 0;
  let seconds = 0;
  let withDuration = 0;
  const sources = {};
  const languages = {};

  for (const item of items) {
    const created = new Date(item.createdAt);
    if (!Number.isNaN(created.getTime())) {
      if (created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth()) thisMonth += 1;
      if (created.getTime() >= weekAgo) last7 += 1;
    }

    words += countWords(item.transcript || '');

    const duration = getDurationSeconds(item);
    if (duration) {
      seconds += duration;
      withDuration += 1;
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
    thisMonth,
    last7,
    words,
    seconds,
    withDuration,
    sourceRows,
    languageRows,
    recent,
  };
}

// One bucket per local calendar day, oldest first, ending today.
export function buildDaily(allItems = [], days = 30, now = new Date()) {
  // Same rule as the number tiles: only finished transcripts count.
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