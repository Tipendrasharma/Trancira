import { useCallback, useEffect, useRef, useState } from 'react';

import { transcriptService } from '../services/transcript/transcript.service';
import { TRANSCRIPTS_CHANGED } from '../utils/liveEvents';

const normalize = (data) => (Array.isArray(data) ? data : data?.transcripts || data?.data || []);
const MAX_BACKOFF_MS = 5 * 60 * 1000;
const PROCESSING_POLL_MS = 5000; // check more often while a transcript is being built

/**
 * The user's transcripts, kept up to date without a page reload.
 *
 * It refreshes when: the page opens, every `intervalMs` while the tab is visible, the tab or window
 * regains focus, the network comes back, or any page calls notifyTranscriptsChanged()
 * (after generating or deleting a transcript). If a refresh fails, the last good data stays on
 * screen and retries slow down automatically.
 *
 * status: 'loading' | 'ready' | 'stale' (last refresh failed, old data shown) | 'error' (no data at all)
 */
export function useLiveTranscripts({ intervalMs = 30000 } = {}) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  const requestIdRef = useRef(0);
  const signatureRef = useRef(null);
  const lastFetchRef = useRef(0);
  const failuresRef = useRef(0);
  const processingRef = useRef(false);

  const refresh = useCallback(async () => {
    const requestId = ++requestIdRef.current; // ignore answers from older requests
    setIsRefreshing(true);

    try {
      const list = normalize(await transcriptService.getTranscriptHistory());
      if (requestId !== requestIdRef.current) return;

      // Only replace the list when something actually changed, so charts do not redraw for nothing.
      const signature = list.map((item) => item._id).join('|');
      if (signature !== signatureRef.current) {
        signatureRef.current = signature;
        setItems(list);
      }

      processingRef.current = list.some((item) => item.status === 'processing');
      failuresRef.current = 0;
      lastFetchRef.current = Date.now();
      setUpdatedAt(new Date());
      setStatus('ready');
    } catch {
      if (requestId !== requestIdRef.current) return;
      failuresRef.current += 1;
      setStatus((current) => (current === 'ready' || current === 'stale' ? 'stale' : 'error'));
    } finally {
      if (requestId === requestIdRef.current) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    let timer;
    const schedule = () => {
      const base = processingRef.current ? PROCESSING_POLL_MS : intervalMs;
      const delay = Math.min(base * 2 ** failuresRef.current, MAX_BACKOFF_MS);
      timer = setTimeout(async () => {
        if (document.visibilityState === 'visible') await refresh();
        schedule();
      }, delay);
    };
    schedule();

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchRef.current > 10000) refresh();
    };

    document.addEventListener('visibilitychange', onVisibleOrFocus);
    window.addEventListener('focus', onVisibleOrFocus);
    window.addEventListener('online', refresh);
    window.addEventListener(TRANSCRIPTS_CHANGED, refresh);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
      window.removeEventListener('focus', onVisibleOrFocus);
      window.removeEventListener('online', refresh);
      window.removeEventListener(TRANSCRIPTS_CHANGED, refresh);
    };
  }, [refresh, intervalMs]);

  return { items, status, isRefreshing, updatedAt, refresh };
}