// File: frontend/src/utils/Media.js

// 1. YouTube ID Extractor
export function getYouTubeId(url = '') {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

// 2. Instagram Shortcode Extractor (Reels & Posts)
export function getInstagramShortcode(url = '') {
  if (!url) return null;
  const match = url.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]+)/i);
  return match ? match[1] : null;
}

// 3. Active Segment Finder for Live Karaoke Sync
export function findActiveIndex(segments = [], currentTime = 0) {
  if (!Array.isArray(segments) || segments.length === 0) return -1;
  return segments.findIndex(
    (seg) => currentTime >= seg.start && currentTime <= seg.end
  );
}

// 4. Timecode Formatter Helper (Seconds -> MM:SS)
export function formatTimecode(seconds = 0) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const MAX_FILE_BYTES = 500 * 1024 * 1024; // 500 MB limit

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

export function validateMediaFile(file) {
  if (!file) return 'Choose a file to continue.';
  const isMedia = file.type?.startsWith('audio/') || file.type?.startsWith('video/');
  if (!isMedia) return 'Please choose an audio or video file.';
  if (file.size > MAX_FILE_BYTES) return 'That file is larger than 500 MB.';
  return '';
}

// YouTube oEmbed Fetcher
export async function fetchYouTubeOembed(url) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const res = await fetch(oembedUrl);
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    return null;
  }
}

// Generates an instant thumbnail snapshot from local video file using a fast canvas
export function generateVideoThumbnail(file) {
  return new Promise((resolve) => {
    if (!file?.type?.startsWith('video/')) return resolve(null);

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = URL.createObjectURL(file);
    video.currentTime = 0.5;

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        URL.revokeObjectURL(video.src);
        resolve(dataUrl);
      } catch (_) {
        resolve(null);
      }
    };

    video.onerror = () => resolve(null);
  });
}

// Builds the media object for ALL URLs (YouTube, Instagram, Facebook, TikTok)
export async function buildUrlMedia(rawUrl) {
  const url = (rawUrl || '').trim();
  const ytId = getYouTubeId(url);
  const instaCode = getInstagramShortcode(url);
  const isFb = url.includes('facebook.com') || url.includes('fb.watch');
  const isTikTok = url.includes('tiktok.com');

  // Case A: YouTube
  if (ytId) {
    const meta = await fetchYouTubeOembed(url);
    return {
      type: 'url',
      url,
      title: meta?.title || `YouTube Video [ID: ${ytId}]`,
      channelName: meta?.author_name || 'YouTube',
      subtitle: meta?.author_name ? `${meta.author_name} • YouTube` : url,
      thumbnail: meta?.thumbnail_url || `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      duration: 'Stream Track',
      size: 'Remote URL',
    };
  }

  // Case B: Instagram Reel
  if (instaCode) {
    return {
      type: 'url',
      url,
      title: `Instagram Reel [${instaCode}]`,
      channelName: 'Instagram Creator',
      subtitle: 'Instagram Reel Video Stream',
      thumbnail: null,
      duration: 'Reel Stream',
      size: 'Remote URL',
    };
  }

  // Case C: Facebook Video
  if (isFb) {
    return {
      type: 'url',
      url,
      title: 'Facebook Video Stream',
      channelName: 'Facebook',
      subtitle: 'Facebook Video Stream',
      thumbnail: null,
      duration: 'Stream Track',
      size: 'Remote URL',
    };
  }

  // Case D: TikTok Video
  if (isTikTok) {
    return {
      type: 'url',
      url,
      title: 'TikTok Video Stream',
      channelName: 'TikTok Creator',
      subtitle: 'TikTok Video Stream',
      thumbnail: null,
      duration: 'TikTok Clip',
      size: 'Remote URL',
    };
  }

  // Case E: Generic Web Video
  return {
    type: 'url',
    url,
    title: 'Remote Video Stream',
    channelName: 'Web Media',
    subtitle: url,
    thumbnail: null,
    duration: 'Stream Track',
    size: 'Remote URL',
  };
}

// Builds the media object when a local file is dropped (WITH INSTANT THUMBNAIL)
export async function buildFileMedia(file) {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  const isVideo = file.type?.startsWith('video/');

  // Generate real snapshot thumbnail from video frame
  const thumbnail = isVideo ? await generateVideoThumbnail(file) : null;

  return {
    type: 'file',
    fileInstance: file, // Keep real file instance
    title: file.name,
    subtitle: `${sizeMb} MB • ${file.type || 'audio/video'}`,
    thumbnail,
    duration: isVideo ? 'Video File' : 'Audio File',
    size: `${sizeMb} MB`,
  };
}