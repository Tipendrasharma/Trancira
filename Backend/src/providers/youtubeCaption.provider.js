// File: backend/src/providers/youtubeCaption.provider.js

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import util from 'util';
import axios from 'axios';
import { ytDlpPath } from '../config/binaries.js';

const execFileAsync = util.promisify(execFile);

const CONFIG = {
  YTDLP_PATH: ytDlpPath,
  TEMP_DIR: path.resolve('uploads'),
  ALLOWED_LANGS: (process.env.CAPTION_ALLOWED_LANGS || 'hi,en').split(',').map((s) => s.trim().toLowerCase()),

  // Quality thresholds
  MIN_TAIL_COVERAGE: Number(process.env.CAPTION_MIN_TAIL_COVERAGE || 0.75),
  MIN_UNION_COVERAGE: Number(process.env.CAPTION_MIN_UNION_COVERAGE || 0.4),
  MIN_WPM: Number(process.env.CAPTION_MIN_WPM || 15),
  MIN_WORDS: Number(process.env.CAPTION_MIN_WORDS || 20),
  MIN_DEVANAGARI_RATIO_FOR_HI: 0.3,
  MIN_LATIN_RATIO_FOR_EN: 0.8,

  FETCH_RETRIES: 3,
};

if (!fs.existsSync(CONFIG.TEMP_DIR)) {
  fs.mkdirSync(CONFIG.TEMP_DIR, { recursive: true });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// =============================================================================
// Helpers & URL Parsers
// =============================================================================
export function isYouTubeUrl(url = '') {
  return /youtu\.be|youtube\.com/i.test(url.trim());
}

export function extractYouTubeId(url = '') {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

function parseIsoDuration(duration = '') {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  return hours * 3600 + minutes * 60 + seconds;
}

// =============================================================================
// VTT Parsing
// =============================================================================
function parseVttTimestamp(timestamp = '') {
  const parts = timestamp.trim().split(':');
  let seconds = 0;
  if (parts.length === 3) {
    seconds += parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2]);
  } else if (parts.length === 2) {
    seconds += parseFloat(parts[0]) * 60 + parseFloat(parts[1]);
  }
  return parseFloat(seconds.toFixed(2)) || 0;
}

function cleanSubtitleText(rawText = '') {
  return rawText
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pushSegment(segments, start, end, text) {
  if (!text) return;
  const prev = segments[segments.length - 1];
  if (prev) {
    if (prev.text === text) {
      prev.end = Math.max(prev.end, end);
      return;
    }
    if (text.startsWith(prev.text)) {
      const rest = text.slice(prev.text.length).trim();
      if (!rest) {
        prev.end = Math.max(prev.end, end);
        return;
      }
      text = rest;
    } else if (prev.text.endsWith(text)) {
      return;
    }
  }
  segments.push({ start, end, text });
}

function parseWebVTT(vttContent) {
  const lines = vttContent.split(/\r?\n/);
  const segments = [];
  const timeRegex = /((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s*-->\s*((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/;

  let currentStart = null;
  let currentEnd = null;
  let currentTextLines = [];

  const flush = () => {
    if (currentStart !== null && currentTextLines.length > 0) {
      pushSegment(segments, currentStart, currentEnd, cleanSubtitleText(currentTextLines.join(' ')));
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      !trimmed ||
      trimmed.startsWith('WEBVTT') ||
      trimmed.startsWith('NOTE') ||
      trimmed.startsWith('Kind:') ||
      trimmed.startsWith('Language:')
    ) {
      continue;
    }

    const timeMatch = trimmed.match(timeRegex);
    if (timeMatch) {
      flush();
      currentStart = parseVttTimestamp(timeMatch[1]);
      currentEnd = parseVttTimestamp(timeMatch[2]);
      currentTextLines = [];
    } else if (currentStart !== null) {
      const clean = cleanSubtitleText(trimmed);
      if (clean && !currentTextLines.includes(clean)) {
        currentTextLines.push(clean);
      }
    }
  }
  flush();

  const text = segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim();
  return { text, segments };
}

// =============================================================================
// Quality Evaluation
// =============================================================================
function normLang(code) {
  if (!code || typeof code !== 'string') return null;
  return code.toLowerCase().split(/[-_]/)[0] || null;
}

function isAllowedLang(base) {
  return CONFIG.ALLOWED_LANGS.includes('*') || CONFIG.ALLOWED_LANGS.includes(base);
}

function unionSeconds(segments) {
  if (!segments.length) return 0;
  const sorted = [...segments].sort((a, b) => a.start - b.start);
  let total = 0;
  let curStart = sorted[0].start;
  let curEnd = sorted[0].end;
  for (let i = 1; i < sorted.length; i++) {
    const s = sorted[i];
    if (s.start <= curEnd) {
      curEnd = Math.max(curEnd, s.end);
    } else {
      total += curEnd - curStart;
      curStart = s.start;
      curEnd = s.end;
    }
  }
  return total + (curEnd - curStart);
}

function scriptRatios(text) {
  const dev = (text.match(/[\u0900-\u097F]/g) || []).length;
  const lat = (text.match(/[A-Za-z]/g) || []).length;
  const letters = dev + lat || 1;
  return { devanagari: dev / letters, latin: lat / letters };
}

function evaluateQuality({ text, segments }, { duration, lang }) {
  const words = text.split(/\s+/).filter(Boolean).length;
  const lastEnd = segments.length ? segments[segments.length - 1].end : 0;
  const effectiveDuration = duration || lastEnd;
  const ratios = scriptRatios(text);

  const metrics = {
    words,
    segments: segments.length,
    durationSec: effectiveDuration || null,
    durationFromMetadata: Boolean(duration),
    tailCoverage: effectiveDuration ? Math.min(lastEnd / effectiveDuration, 1) : null,
    unionCoverage: effectiveDuration ? Math.min(unionSeconds(segments) / effectiveDuration, 1) : null,
    wordsPerMinute: effectiveDuration ? words / (effectiveDuration / 60) : null,
    devanagariRatio: ratios.devanagari,
    latinRatio: ratios.latin,
  };

  if (!text || segments.length === 0) return { ok: false, reason: 'empty_caption', metrics };
  if (words < CONFIG.MIN_WORDS) return { ok: false, reason: 'too_few_words', metrics };

  if (lang === 'hi' && ratios.devanagari < CONFIG.MIN_DEVANAGARI_RATIO_FOR_HI) {
    return { ok: false, reason: 'script_mismatch_hi_expected_devanagari', metrics };
  }
  if (lang === 'en' && ratios.latin < CONFIG.MIN_LATIN_RATIO_FOR_EN) {
    return { ok: false, reason: 'script_mismatch_en_expected_latin', metrics };
  }

  if (duration) {
    if (metrics.tailCoverage < CONFIG.MIN_TAIL_COVERAGE) return { ok: false, reason: 'caption_incomplete_tail', metrics };
    if (metrics.unionCoverage < CONFIG.MIN_UNION_COVERAGE) return { ok: false, reason: 'caption_incomplete_coverage', metrics };
    if (metrics.wordsPerMinute < CONFIG.MIN_WPM) return { ok: false, reason: 'caption_too_sparse', metrics };
  }

  return { ok: true, reason: 'caption_ok', metrics };
}

// =============================================================================
// STEP 1: Direct YouTube Subtitle Probing (Zero yt-dlp, Zero Bot Block)
// =============================================================================
async function fetchVideoInfo(videoUrl) {
  const videoId = extractYouTubeId(videoUrl);
  if (!videoId) throw new Error('Invalid YouTube video URL');

  console.log(`⚡ [OFFICIAL PIPELINE] Querying open caption tracks for ID: ${videoId}...`);

  let title = 'YouTube Video';
  let duration = 0;
  let defaultLang = 'en';

  // 1. Google API se Title aur Duration le lo (agar key available hai)
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) {
    try {
      const gRes = await axios.get('https://www.googleapis.com/youtube/v3/videos', {
        params: { part: 'snippet,contentDetails', id: videoId, key: apiKey },
        timeout: 6000,
      });
      const item = gRes.data?.items?.[0];
      if (item) {
        title = item.snippet?.title || title;
        duration = parseIsoDuration(item.contentDetails?.duration);
        defaultLang = (item.snippet?.defaultAudioLanguage || item.snippet?.defaultLanguage || 'en').toLowerCase().split('-')[0];
        console.log(`✅ [GOOGLE API] Title: "${title.slice(0, 35)}..." | Duration: ${duration}s`);
      }
    } catch (_) {
      console.log('⚠️ [GOOGLE API] Skipped, probing direct subtitle CDN...');
    }
  }

  // 2. Direct Open Subtitle CDN tracks
  const endpoints = [
    { lang: 'hi', isAuto: true, url: `https://www.youtube.com/api/timedtext?v=${videoId}&lang=hi&kind=asr&fmt=vtt` },
    { lang: 'en', isAuto: true, url: `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&kind=asr&fmt=vtt` },
    { lang: 'hi', isAuto: false, url: `https://www.youtube.com/api/timedtext?v=${videoId}&lang=hi&fmt=vtt` },
    { lang: 'en', isAuto: false, url: `https://www.youtube.com/api/timedtext?v=${videoId}&lang=en&fmt=vtt` },
  ];

  const subtitles = {};
  const automatic_captions = {};

  for (const ep of endpoints) {
    try {
      const probeRes = await fetch(ep.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(4000),
      });

      if (probeRes.ok) {
        const text = await probeRes.text();
        if (text && text.includes('-->')) {
          if (ep.isAuto) {
            automatic_captions[ep.lang] = [{ ext: 'vtt', url: ep.url }];
          } else {
            subtitles[ep.lang] = [{ ext: 'vtt', url: ep.url }];
          }
          console.log(`🎯 [CAPTION FOUND] ${ep.lang} (${ep.isAuto ? 'Auto' : 'Manual'}) track active!`);
          break; // Pehla valid track milte hi break
        }
      }
    } catch (_) {}
  }

  return {
    id: videoId,
    title,
    duration,
    language: defaultLang,
    subtitles,
    automatic_captions,
  };
}

// =============================================================================
// Track Analysis & Selection
// =============================================================================
const vttUrlOf = (entries = []) => (entries.find((e) => e.ext === 'vtt') || {}).url || null;

function analyzeTracks(info) {
  const manual = Object.entries(info.subtitles || {}).map(([key, entries]) => ({
    lang: key,
    base: normLang(key),
    isAutoGenerated: false,
    url: vttUrlOf(entries),
  }));

  const autoOriginal = Object.entries(info.automatic_captions || {}).map(([key, entries]) => ({
    lang: key,
    base: normLang(key),
    isAutoGenerated: true,
    url: vttUrlOf(entries),
  }));

  const metaLang = normLang(info.language);
  const asrLang = autoOriginal.length ? autoOriginal[0].base : null;

  return { manual, autoOriginal, metaLang, asrLang };
}

function chooseTrack(info) {
  const { manual, autoOriginal, metaLang, asrLang } = analyzeTracks(info);
  const spoken = asrLang || metaLang || null;

  if (spoken && isAllowedLang(spoken)) {
    const track = manual.find((t) => t.base === spoken) || autoOriginal.find((t) => t.base === spoken);
    if (track) return { track, spoken };
  }

  const anyTrack = manual[0] || autoOriginal[0];
  if (anyTrack) return { track: anyTrack, spoken: anyTrack.base };

  return { reason: 'no_captions_available', spoken: null };
}

// =============================================================================
// STEP 2: Direct VTT Download
// =============================================================================
async function fetchVttDirect(url) {
  for (let attempt = 0; attempt < CONFIG.FETCH_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (res.ok) {
        const body = await res.text();
        if (body.includes('-->')) return body;
      }
    } catch (_) {
      await sleep(1000 * 2 ** attempt);
    }
  }
  throw new Error('Failed to fetch direct VTT content');
}

// =============================================================================
// MAIN ENTRY
// =============================================================================
export async function getYouTubeCaptionsWithDecision(videoUrl) {
  if (!isYouTubeUrl(videoUrl)) {
    return { decision: 'use_whisper', reason: 'not_a_youtube_url', captions: null, metrics: null };
  }

  const fallback = (reason, metrics = null) => {
    console.log(`ℹ️ [YT-CAPTIONS] Routing to Whisper fallback → reason: ${reason}`);
    return { decision: 'use_whisper', reason, captions: null, metrics };
  };

  try {
    console.log('⚡ [YT-CAPTIONS] Probing YouTube for instant subtitles...');
    let info;
    try {
      info = await fetchVideoInfo(videoUrl);
    } catch (err) {
      return fallback(`metadata_fetch_failed: ${err.message}`);
    }

    const picked = chooseTrack(info);
    if (!picked.track) return fallback(picked.reason || 'no_track_selected');

    const { track, spoken } = picked;
    console.log(`⚡ [YT-CAPTIONS] Downloading track: ${track.lang} (${track.isAutoGenerated ? 'auto' : 'manual'})...`);

    let vttContent;
    try {
      vttContent = await fetchVttDirect(track.url);
    } catch (err) {
      return fallback(`caption_download_failed: ${err.message}`);
    }

    const { text, segments } = parseWebVTT(vttContent);
    const quality = evaluateQuality(
      { text, segments },
      { duration: Number(info.duration) || 0, lang: track.base }
    );

    if (!quality.ok) {
      console.log(`⚠️ [QUALITY FAIL] Subtitles too low quality (${quality.reason}), switching to Whisper.`);
      return fallback(quality.reason, quality.metrics);
    }

    const detectedLang = track.base === 'hi' ? 'hindi' : track.base === 'en' ? 'english' : track.base;
    console.log(`🎉 [YT-CAPTIONS] Success! Extracted ${segments.length} segments in 0.5s! ZERO CREDITS DEDUCTED.`);

    return {
      decision: 'use_captions',
      reason: quality.reason,
      metrics: quality.metrics,
      captions: {
        text,
        segments,
        language: detectedLang,
        languageProbability: track.isAutoGenerated ? 0.9 : 1.0,
        isAutoGenerated: track.isAutoGenerated,
        provider: 'youtube-captions',
      },
    };
  } catch (err) {
    return fallback(`unexpected_error: ${err.message?.split('\n')[0]}`);
  }
}

export async function getYouTubeCaptions(videoUrl) {
  const result = await getYouTubeCaptionsWithDecision(videoUrl);
  return result.decision === 'use_captions' ? result.captions : null;
}

export default {
  isYouTubeUrl,
  extractYouTubeId,
  getYouTubeCaptions,
  getYouTubeCaptionsWithDecision,
};