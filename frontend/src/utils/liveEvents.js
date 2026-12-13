// Lets any page tell the dashboard "your transcripts changed, refresh now".
export const TRANSCRIPTS_CHANGED = 'transcripts:changed';

export const notifyTranscriptsChanged = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(TRANSCRIPTS_CHANGED));
};