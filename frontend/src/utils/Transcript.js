// Seconds -> MM:SS (or H:MM:SS for long recordings)
export const formatTimecode = (seconds = 0) => {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = m.toString().padStart(2, '0');
  const ss = s.toString().padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

// Handles watch?v=, youtu.be/, /shorts/, /embed/, /live/ (the old regex missed Shorts).
export const getYouTubeId = (input = '') => {
  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^(www|m|music)\./, '');
    let id = null;

    if (host === 'youtu.be') {
      id = url.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com') {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else id = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/)?.[1] ?? null;
    }

    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
};

/**
 * Index of the segment that is "current" at `time` (seconds), or -1 before the first one.
 * Binary search, so it stays instant even for hour-long transcripts. A segment stays
 * active until the next one starts, which matches how YouTube captions behave.
 */
export const findActiveIndex = (segments, time) => {
  if (!segments?.length || typeof time !== 'number') return -1;

  let lo = 0;
  let hi = segments.length - 1;
  let answer = -1;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((segments[mid].start ?? 0) <= time + 0.05) {
      answer = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return answer;
};

// HH:MM:SS, used by the audio player's clock.
export const formatClock = (seconds = 0) => {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => n.toString().padStart(2, '0')).join(':');
};

export const REFLOW_OPTIONS = [
  { value: 0, label: 'Original' },
  { value: 15, label: 'Reflow 15s' },
  { value: 30, label: 'Reflow 30s' },
  { value: 60, label: 'Reflow 1m' },
  { value: 120, label: 'Reflow 2m' },
  { value: 300, label: 'Reflow 5m' },
];

/**
 * Merges consecutive segments into longer paragraphs.
 * A new paragraph starts once the next segment begins `windowSeconds` or more after the
 * paragraph's own start. windowSeconds = 0 returns the original segments untouched.
 */
export const reflowSegments = (segments = [], windowSeconds = 0) => {
  if (!windowSeconds || segments.length === 0) return segments;

  const merged = [];
  let current = null;

  for (const seg of segments) {
    const text = (seg.text || '').trim();
    if (!text) continue;

    if (current && (seg.start ?? 0) - current.start < windowSeconds) {
      current.text += ` ${text}`;
      current.end = seg.end ?? current.end;
    } else {
      if (current) merged.push(current);
      current = { start: seg.start ?? 0, end: seg.end ?? seg.start ?? 0, text };
    }
  }
  if (current) merged.push(current);
  return merged;
};

export const countWords = (text = '') => text.trim().split(/\s+/).filter(Boolean).length;