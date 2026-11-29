export function getYouTubeId(url = '') {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

export function findActiveIndex(segments = [], currentTime = 0) {
  if (!Array.isArray(segments) || segments.length === 0) return -1;
  return segments.findIndex(
    (seg) => currentTime >= seg.start && currentTime <= seg.end
  );
}

// 3. Timecode Formatter Helper (Seconds -> MM:SS)
export function formatTimecode(seconds = 0) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const MAX_FILE_BYTES = 500 * 1024 * 1024; // matches the "up to 500 MB" limit shown in the UI

// Returns an error message, or '' when the link is fine.
export function validateMediaUrl(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Paste a link to continue.';
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol');
    return '';
  } catch {
    return 'Enter a valid link that starts with https://';
  }
}

// Returns an error message, or '' when the file is fine.
export function validateMediaFile(file) {
  if (!file) return 'Choose a file to continue.';
  const isMedia = file.type.startsWith('audio/') || file.type.startsWith('video/');
  if (!isMedia) return 'Please choose an audio or video file.';
  if (file.size > MAX_FILE_BYTES) return 'That file is larger than 500 MB.';
  return '';
}

// The same media objects the dashboard builds when a link is imported or a file is dropped.
export function buildUrlMedia(rawUrl) {
  const url = rawUrl.trim();
  const ytId = getYouTubeId(url);
  return {
    type: 'url',
    url,
    title: ytId ? `YouTube Video [ID: ${ytId}]` : 'Remote Video Stream',
    subtitle: url,
    thumbnail: ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null,
    duration: 'Stream Track',
    size: 'Remote URL',
  };
}

export function buildFileMedia(file) {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  return {
    type: 'file',
    fileInstance: file,
    title: file.name,
    subtitle: `${sizeMb} MB • ${file.type || 'audio/video'}`,
    thumbnail: null,
    duration: 'Detecting audio...',
    size: `${sizeMb} MB`,
  };
}