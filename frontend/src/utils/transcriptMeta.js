// Shared helpers for reading a transcript record from the history API.

// 'youtube' | 'links' | 'audio-file' | 'video-file' | 'other'
export const classifySource = (item) => {
  const name = item?.originalFileName || '';
  if (item?.source === 'video-url') return name.includes('youtu') ? 'youtube' : 'links';
  if (item?.source === 'video-file') return 'video-file';
  if (item?.source === 'audio-file') return 'audio-file';
  return 'other';
};

// A readable title: the file name, or the first words of the transcript for links.
export const getSmartTitle = (item) => {
  const name = item?.originalFileName;
  if (!name?.startsWith('http')) return name || 'Untitled audio';

  const text = item?.transcript?.trim();
  if (text) {
    const words = text.split(/\s+/).slice(0, 6).join(' ');
    return words.charAt(0).toUpperCase() + words.slice(1) + '...';
  }
  try {
    return `Recording from ${new URL(name).hostname.replace('www.', '')}`;
  } catch {
    return 'Online media stream';
  }
};