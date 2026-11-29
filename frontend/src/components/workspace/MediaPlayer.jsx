import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

import WaveformPlayer from './WaveformPlayer';

const POLL_MS = 250; // how often we read the playhead (fast enough for caption-style highlighting)

// Load the YouTube IFrame API once for the whole app.
let ytApiPromise = null;
function loadYouTubeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null; // allow a retry later
        reject(new Error('YouTube API failed to load'));
      };
      document.head.appendChild(script);
    });
  }
  return ytApiPromise;
}

/**
 * source:
 *   { kind: 'youtube', videoId }
 *   { kind: 'file', url, isVideo }
 * onTime(seconds) is called while playing and after every seek.
 * Ref handle: seekTo(seconds), play(), pause()
 */
const MediaPlayer = forwardRef(function MediaPlayer({ source, onTime, className = '' }, ref) {
  const mediaRef = useRef(null); // <video>
  const waveRef = useRef(null); // WaveformPlayer (audio files)
  const ytRef = useRef(null); // YT.Player
  const ytHostRef = useRef(null);
  const onTimeRef = useRef(onTime);
  const [ytFailed, setYtFailed] = useState(false);

  useEffect(() => {
    onTimeRef.current = onTime;
  });

  useImperativeHandle(ref, () => ({
    seekTo(seconds) {
      const t = Math.max(0, Number(seconds) || 0);
      if (waveRef.current) {
        waveRef.current.seekTo(t);
      } else if (ytRef.current?.seekTo) {
        ytRef.current.seekTo(t, true);
        ytRef.current.playVideo?.();
        onTimeRef.current?.(t);
      } else if (mediaRef.current) {
        mediaRef.current.currentTime = t;
        mediaRef.current.play?.().catch(() => {});
      }
    },
    play() {
      if (waveRef.current) waveRef.current.play();
      else if (ytRef.current?.playVideo) ytRef.current.playVideo();
      else mediaRef.current?.play?.().catch(() => {});
    },
    pause() {
      if (waveRef.current) waveRef.current.pause();
      else if (ytRef.current?.pauseVideo) ytRef.current.pauseVideo();
      else mediaRef.current?.pause?.();
    },
  }));

  const videoId = source?.kind === 'youtube' ? source.videoId : null;

  // YouTube: create the player, poll the playhead while playing.
  useEffect(() => {
    if (!videoId) return undefined;

    let cancelled = false;
    let player = null;
    let timer = null;
    setYtFailed(false);

    const stopPolling = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const startPolling = () => {
      if (timer) return;
      timer = setInterval(() => {
        const t = player?.getCurrentTime?.();
        if (typeof t === 'number') onTimeRef.current?.(t);
      }, POLL_MS);
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;

        // YT replaces its target node with an iframe, so give it a throwaway child.
        const mount = document.createElement('div');
        ytHostRef.current.appendChild(mount);

        player = new YT.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: () => {
              if (!cancelled) ytRef.current = player;
            },
            onStateChange: (e) => {
              if (e.data === YT.PlayerState.PLAYING) {
                startPolling();
              } else {
                stopPolling();
                const t = player?.getCurrentTime?.(); // sync once on pause / end / seek
                if (typeof t === 'number') onTimeRef.current?.(t);
              }
            },
            onError: () => {
              if (!cancelled) setYtFailed(true);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setYtFailed(true);
      });

    return () => {
      cancelled = true;
      stopPolling();
      ytRef.current = null;
      try {
        player?.destroy?.();
      } catch {
        /* already gone */
      }
      if (ytHostRef.current) ytHostRef.current.innerHTML = '';
    };
  }, [videoId]);

  if (!source) return null;

  if (source.kind === 'youtube') {
    return (
      <div className={`overflow-hidden rounded-2xl bg-black shadow-card ${className}`}>
        <div className="relative aspect-video w-full">
          <div ref={ytHostRef} className="absolute inset-0 [&>iframe]:h-full [&>iframe]:w-full" />
          {ytFailed && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black px-6 text-center">
              <p className="text-[14px] text-zinc-300">This video cannot be played here.</p>
              <a
                href={`https://www.youtube.com/watch?v=${videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] text-zinc-400 underline underline-offset-4 hover:text-white"
              >
                Open on YouTube
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  const handleTime = (e) => onTimeRef.current?.(e.currentTarget.currentTime);

  if (source.isVideo) {
    return (
      <div className={`overflow-hidden rounded-2xl bg-black shadow-card ${className}`}>
        <video
          ref={mediaRef}
          src={source.url}
          controls
          playsInline
          preload="metadata"
          onTimeUpdate={handleTime}
          onSeeked={handleTime}
          className="aspect-video w-full bg-black object-contain"
        />
      </div>
    );
  }

  return <WaveformPlayer ref={waveRef} url={source.url} onTime={onTime} className={className} />;
});

export default MediaPlayer;
