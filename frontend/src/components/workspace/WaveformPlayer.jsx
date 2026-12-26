import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowClockwise, ArrowCounterClockwise, Pause, Play } from '@phosphor-icons/react';

import { formatClock, formatTimecode } from '../../utils/Transcript';

const PEAKS_PER_SEC = 10; // waveform resolution
const WINDOW_SECONDS = 30; // how much audio is visible at once, centred on the playhead
const RULER_H = 26;
const MAX_DECODE_BYTES = 40 * 1024 * 1024; // larger files skip the waveform (decoding needs a lot of memory)
const SPEEDS = [1, 1.25, 1.5, 2];
const PLAYHEAD = '#ef4444';

// Reads the theme colours from CSS variables, so the canvas follows light/dark instantly.
const readInk = () => {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim();
  return value ? value.split(/\s+/).join(',') : '255,255,255';
};

// Decodes the file once at a low sample rate and keeps only the loudness per 1/10 second.
async function computePeaks(url) {
  const response = await fetch(url);
  const data = await response.arrayBuffer();
  if (data.byteLength > MAX_DECODE_BYTES) return null;

  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  const ctx = new Ctx({ sampleRate: 8000 });
  try {
    const buffer = await ctx.decodeAudioData(data);
    const perPeak = Math.floor(buffer.sampleRate / PEAKS_PER_SEC);
    const count = Math.ceil(buffer.length / perPeak);
    const peaks = new Float32Array(count);

    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const samples = buffer.getChannelData(ch);
      for (let i = 0; i < count; i++) {
        let max = 0;
        const end = Math.min(samples.length, (i + 1) * perPeak);
        for (let j = i * perPeak; j < end; j++) {
          const v = Math.abs(samples[j]);
          if (v > max) max = v;
        }
        if (max > peaks[i]) peaks[i] = max;
      }
    }

    let top = 0.01;
    for (let i = 0; i < count; i++) if (peaks[i] > top) top = peaks[i];
    for (let i = 0; i < count; i++) peaks[i] = Math.pow(peaks[i] / top, 0.7); // lift quiet parts a little
    return peaks;
  } finally {
    ctx.close?.();
  }
}

/**
 * Audio player with a scrolling waveform, a fixed playhead and a time ruler.
 * Ref handle (same as MediaPlayer): seekTo(seconds), play(), pause().
 */
const WaveformPlayer = forwardRef(function WaveformPlayer({ url, onTime, className = '' }, ref) {
  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const rafRef = useRef(null);
  const peaksRef = useRef(null);
  const durationRef = useRef(0);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const inkRef = useRef('255,255,255');
  const dragRef = useRef(null);
  const lastTenthRef = useRef(-1);
  const onTimeRef = useRef(onTime);

  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [wave, setWave] = useState('loading'); // 'loading' | 'ready' | 'unavailable'
  const [error, setError] = useState(false);

  useEffect(() => {
    onTimeRef.current = onTime;
  });

  const draw = useCallback((t) => {
    const canvas = canvasRef.current;
    const { width, height, dpr } = sizeRef.current;
    if (!canvas || !width) return;

    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);

    const ink = inkRef.current;
    const waveH = height - RULER_H;
    const mid = waveH / 2;
    const pxPerSec = width / WINDOW_SECONDS;
    const startTime = t - WINDOW_SECONDS / 2;
    const dur = durationRef.current;
    const peaks = peaksRef.current;

    // Waveform bars
    for (let x = 0; x < width; x += 4) {
      const at = startTime + x / pxPerSec;
      if (at < 0 || (dur && at > dur)) {
        g.fillStyle = `rgba(${ink},0.14)`;
        g.fillRect(x, mid - 0.5, 2, 1);
        continue;
      }
      const amp = peaks ? peaks[Math.min(peaks.length - 1, Math.floor(at * PEAKS_PER_SEC))] || 0 : 0;
      const h = Math.max(2, amp * waveH * 0.86);
      g.fillStyle = `rgba(${ink},${at <= t ? 0.82 : 0.3})`;
      g.fillRect(x, mid - h / 2, 2, h);
    }

    // Ruler
    g.font = '11px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'center';
    for (let sec = Math.ceil(startTime); sec <= startTime + WINDOW_SECONDS; sec++) {
      if (sec < 0 || (dur && sec > dur)) continue;
      const x = (sec - startTime) * pxPerSec;
      const major = sec % 5 === 0;
      g.fillStyle = `rgba(${ink},${major ? 0.4 : 0.18})`;
      g.fillRect(x, waveH + 4, 1, major ? 8 : 4);
      if (major) {
        g.fillStyle = `rgba(${ink},0.5)`;
        g.fillText(formatTimecode(sec), x, waveH + 22);
      }
    }

    // Playhead
    g.fillStyle = PLAYHEAD;
    g.fillRect(width / 2 - 1, 0, 2, waveH + 6);
  }, []);

  const report = useCallback(
    (t) => {
      onTimeRef.current?.(t);
      setTime(t);
    },
    []
  );

  // Canvas size (crisp on high-DPI screens)
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = wrap.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sizeRef.current = { width, height, dpr };
      draw(audioRef.current?.currentTime || 0);
    };

    inkRef.current = readInk();
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    // Redraw instantly when the theme class changes
    const themeObserver = new MutationObserver(() => {
      inkRef.current = readInk();
      draw(audioRef.current?.currentTime || 0);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      observer.disconnect();
      themeObserver.disconnect();
    };
  }, [draw]);

  // Waveform data
  useEffect(() => {
    let cancelled = false;
    peaksRef.current = null;
    setWave('loading');

    computePeaks(url)
      .then((peaks) => {
        if (cancelled) return;
        peaksRef.current = peaks;
        setWave(peaks ? 'ready' : 'unavailable');
        draw(audioRef.current?.currentTime || 0);
      })
      .catch(() => {
        if (!cancelled) setWave('unavailable');
      });

    return () => {
      cancelled = true;
    };
  }, [url, draw]);

  // Smooth playhead while playing
  const startLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const tick = () => {
      const t = audioRef.current?.currentTime || 0;
      draw(t);
      const tenth = Math.floor(t * 10);
      if (tenth !== lastTenthRef.current) {
        lastTenthRef.current = tenth;
        setTime(t);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [draw]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const seek = useCallback(
    (seconds) => {
      const audio = audioRef.current;
      if (!audio) return;
      const max = durationRef.current || audio.duration || 0;
      const t = Math.min(Math.max(0, seconds), max || seconds);
      audio.currentTime = t;
      draw(t);
      report(t);
    },
    [draw, report]
  );

  const play = useCallback(() => audioRef.current?.play().catch(() => {}), []);
  const pause = useCallback(() => audioRef.current?.pause(), []);
  const toggle = useCallback(() => (audioRef.current?.paused ? play() : pause()), [play, pause]);

  useImperativeHandle(ref, () => ({
    seekTo(seconds) {
      seek(seconds);
      play();
    },
    play,
    pause,
  }));

  const cycleSpeed = () => {
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  };

  // Drag the waveform to scrub
  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, t: audioRef.current?.currentTime || 0 };
  };
  const onPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const pxPerSec = sizeRef.current.width / WINDOW_SECONDS;
    seek(drag.t - (e.clientX - drag.x) / pxPerSec);
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seek((audioRef.current?.currentTime || 0) - 5);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seek((audioRef.current?.currentTime || 0) + 5);
    } else if (e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  };

  const clock = formatClock(time);
  const head = clock.slice(0, -2);
  const secs = clock.slice(-2);

  const iconBtn =
    'grid h-11 w-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30';

  return (
    <div className={`rounded-3xl bg-surface p-3 shadow-card ${className}`}>
      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        onLoadedMetadata={(e) => {
          durationRef.current = e.currentTarget.duration || 0;
          setDuration(durationRef.current);
          draw(0);
        }}
        onPlay={() => {
          setIsPlaying(true);
          startLoop();
        }}
        onPause={() => {
          setIsPlaying(false);
          cancelAnimationFrame(rafRef.current);
          report(audioRef.current?.currentTime || 0);
        }}
        onEnded={() => {
          setIsPlaying(false);
          cancelAnimationFrame(rafRef.current);
        }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          onTimeRef.current?.(t);
          if (e.currentTarget.paused) {
            draw(t);
            setTime(t);
          }
        }}
        onError={() => setError(true)}
      />

      {/* Waveform + ruler */}
      <div
        ref={wrapRef}
        role="slider"
        tabIndex={0}
        aria-label="Audio position. Arrow keys move 5 seconds, space plays or pauses."
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={clock}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative h-[170px] w-full cursor-grab touch-pan-y select-none overflow-hidden rounded-[20px] bg-ink/[0.03] outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ink/25"
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {wave !== 'ready' && (
          <p className="pointer-events-none absolute inset-x-0 top-3 text-center text-[12px] text-ink-subtle">
            {error
              ? 'This audio could not be loaded.'
              : wave === 'loading'
                ? 'Preparing waveform'
                : 'Waveform is not shown for very large files. Playback still works.'}
          </p>
        )}
      </div>

      {/* Controls */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-[20px] bg-ink/[0.03] p-2">
        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${SPEEDS[speedIdx]}x. Click to change.`}
          className="h-11 min-w-[52px] rounded-full px-3 text-[13px] font-medium tabular-nums text-ink-muted transition-colors hover:bg-ink/[0.07] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
        >
          {SPEEDS[speedIdx]}x
        </button>

        <div className="flex items-center gap-1">
          <button type="button" onClick={() => seek(time - 5)} aria-label="Back 5 seconds" className={iconBtn}>
            <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" />
          </button>

          <div className="rounded-full bg-surface px-5 py-2 shadow-card">
            <span className="text-[24px] font-medium tabular-nums tracking-tight text-ink">{head}</span>
            <span className="text-[24px] font-medium tabular-nums tracking-tight text-ink-faint">{secs}</span>
          </div>

          <button type="button" onClick={() => seek(time + 5)} aria-label="Forward 5 seconds" className={iconBtn}>
            <ArrowClockwise size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="grid h-12 w-12 place-items-center rounded-full bg-cta text-cta-text shadow-card transition-all hover:bg-cta/85 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          {isPlaying ? <Pause size={20} weight="fill" aria-hidden="true" /> : <Play size={20} weight="fill" className="ml-0.5" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
});

export default WaveformPlayer;
