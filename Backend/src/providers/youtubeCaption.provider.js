// File: backend/src/providers/youtubeCaption.provider.js

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import util from 'util';
import { ytDlpPath } from '../config/binaries.js'; 


const execFileAsync = util.promisify(execFile);

const CONFIG = {
  YTDLP_PATH: ytDlpPath,
  YTDLP_COOKIES: process.env.YTDLP_COOKIES || '',
  TEMP_DIR: path.resolve('uploads'),
  META_TIMEOUT_MS: 25000,
  SUB_TIMEOUT_MS: 30000,
PLAYER_CLIENTS: 'web',

  // Kaun si spoken languages ke captions free me use karne hain. '*' = koi bhi language.
  ALLOWED_LANGS: (process.env.CAPTION_ALLOWED_LANGS || 'hi,en').split(',').map((s) => s.trim().toLowerCase()),

  // Quality thresholds
  MIN_TAIL_COVERAGE: Number(process.env.CAPTION_MIN_TAIL_COVERAGE || 0.75),
  MIN_UNION_COVERAGE: Number(process.env.CAPTION_MIN_UNION_COVERAGE || 0.4),
  MIN_WPM: Number(process.env.CAPTION_MIN_WPM || 15),
  MIN_WORDS: Number(process.env.CAPTION_MIN_WORDS || 20),
  MIN_DEVANAGARI_RATIO_FOR_HI: 0.3,
  MIN_LATIN_RATIO_FOR_EN: 0.8,

  FETCH_RETRIES: 4, // 429 par backoff: 1s, 2s, 4s, 8s
};

if (!fs.existsSync(CONFIG.TEMP_DIR)) {
  fs.mkdirSync(CONFIG.TEMP_DIR, { recursive: true });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// =============================================================================
// URL helpers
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

// =============================================================================
// VTT parsing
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

// YouTube auto-captions "rolling" hote hain (har cue pichli line repeat karta hai)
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
// Quality evaluation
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
// yt-dlp helpers
// =============================================================================
function errorSummary(err) {
  const stderr = (err?.stderr || '').toString().trim().split('\n').filter(Boolean);
  return stderr.slice(-2).join(' | ') || err?.message?.split('\n')[0] || 'unknown error';
}

function commonArgs(withClients) {
  const args = ['--no-playlist', '--no-warnings'];
  
  const rawCookie = process.env.YTDLP_COOKIES || './cookies.txt';
  if (fs.existsSync(rawCookie)) {
    const writableCookie = path.join(CONFIG.TEMP_DIR, 'caption_cookies.txt');
    try {
      if (!fs.existsSync(writableCookie)) {
        fs.copyFileSync(rawCookie, writableCookie);
      }
      args.push('--cookies', writableCookie);
    } catch (_) {}
  }

  return args;
}
// STEP 1: metadata (language, duration, saare caption tracks + unke URLs)
// STEP 1: Direct YouTube Metadata & Subtitle Discovery (0% Bot Block, 1-Second ₹0 Cost)


// File: backend/src/providers/youtubeCaption.provider.js

import axios from "axios";

// ISO 8601 Duration Parser (PT4M13S -> seconds)
function parseIsoDuration(duration = "") {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  return hours * 3600 + minutes * 60 + seconds;
}

// STEP 1: Official Google YouTube Data API v3 Engine (10,000 Free Units Daily, 0% Blocks)
// File: backend/src/providers/youtubeCaption.provider.js

import axios from "axios";

// ISO 8601 Duration Parser (PT4M13S -> seconds)
function parseIsoDuration(duration = "") {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  return hours * 3600 + minutes * 60 + seconds;
}

// STEP 1: Official Google YouTube Data API v3 Engine (10,000 Free Units Daily, 0% Blocks)
async function fetchVideoInfo(videoUrl) {
  const videoId = extractYouTubeId(videoUrl);
  if (!videoId) throw new Error("Invalid YouTube video URL");

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY is missing in environment variables.");
  }

  console.log(`⚡ [OFFICIAL GOOGLE API] Querying YouTube Data API v3 for ID: ${videoId}...`);

  try {
    // 1. Fetch Official Video Metadata
    const videoRes = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
      params: {
        part: "snippet,contentDetails",
        id: videoId,
        key: apiKey,
      },
      timeout: 8000,
    });

    const item = videoRes.data?.items?.[0];
    if (!item) {
      throw new Error("Video not found or is private/removed on YouTube.");
    }

    const title = item.snippet?.title || "YouTube Video";
    const duration = parseIsoDuration(item.contentDetails?.duration);
    const spokenLang = (item.snippet?.defaultAudioLanguage || item.snippet?.defaultLanguage || "en").toLowerCase().split("-")[0];

    console.log(`✅ [OFFICIAL GOOGLE API] Title: "${title.slice(0, 40)}..." | Duration: ${duration}s | Spoken: ${spokenLang}`);

    // 2. Fetch Official Caption Tracks
    const captionsRes = await axios.get("https://www.googleapis.com/youtube/v3/captions", {
      params: {
        part: "snippet",
        videoId: videoId,
        key: apiKey,
      },
      timeout: 8000,
    });

    const captionItems = captionsRes.data?.items || [];
    const subtitles = {};
    const automatic_captions = {};

    console.log(`📋 [OFFICIAL GOOGLE API] Found ${captionItems.length} official caption tracks.`);

    captionItems.forEach((c) => {
      const lang = (c.snippet?.language || "en").toLowerCase().split("-")[0];
      const isAuto = c.snippet?.trackKind === "ASR";
      // Official timedtext CDN endpoint (Never blocked when language is known)
      const vttUrl = `https://www.youtube.com/api/timedtext?v=${videoId}&lang=${lang}&fmt=vtt`;

      if (isAuto) {
        automatic_captions[lang] = [{ ext: "vtt", url: vttUrl }];
      } else {
        subtitles[lang] = [{ ext: "vtt", url: vttUrl }];
      }
    });

    return {
      id: videoId,
      title,
      duration,
      language: spokenLang,
      subtitles,
      automatic_captions,
    };

  } catch (err) {
    const errorMsg = err.response?.data?.error?.message || err.message;
    console.error(`❌ [OFFICIAL GOOGLE API ERROR]:`, errorMsg);
    throw new Error(`Google API: ${errorMsg}`);
  }
}
// =============================================================================
// Track analysis: asli (original) tracks hi chuno, auto-translations nahi
// =============================================================================
const vttUrlOf = (entries = []) => (entries.find((e) => e.ext === 'vtt') || {}).url || null;
// Auto-translated tracks ke URL me `tlang=` hota hai
const isTranslated = (entries = []) => entries.some((e) => /[?&]tlang=/.test(e.url || ''));

function analyzeTracks(info) {
  const manual = Object.entries(info.subtitles || {})
    .filter(([key]) => key !== 'live_chat')
    .map(([key, entries]) => ({ lang: key, base: normLang(key), isAutoGenerated: false, url: vttUrlOf(entries) }));

  // Sirf wo auto tracks jo translation NAHI hain => YouTube ASR ka original spoken track
  const autoOriginal = Object.entries(info.automatic_captions || {})
    .filter(([, entries]) => !isTranslated(entries))
    .map(([key, entries]) => ({ lang: key, base: normLang(key), isAutoGenerated: true, url: vttUrlOf(entries) }));

  const metaLang = normLang(info.language);
  const asrLang = autoOriginal.length ? autoOriginal[0].base : null;

  return { manual, autoOriginal, metaLang, asrLang };
}

function chooseTrack(info) {
  const { manual, autoOriginal, metaLang, asrLang } = analyzeTracks(info);

  // Audio-based (ASR) language ko metadata language se zyada bharosemand maano
  const spoken = asrLang || metaLang || null;
  const conflict = Boolean(asrLang && metaLang && asrLang !== metaLang);

  if (spoken) {
    if (!isAllowedLang(spoken)) return { reason: `unsupported_spoken_language: ${spoken}`, spoken, conflict };

    const track =
      manual.find((t) => t.base === spoken) || // uploader ke manual captions best
      autoOriginal.find((t) => t.base === spoken);

    if (!track) return { reason: 'no_caption_for_spoken_language', spoken, conflict };
    return { track, spoken, conflict };
  }

  // Spoken language pata nahi: sirf tab chalo jab manual tracks (allowed languages me) ek hi language ke hon
  const allowedManual = manual.filter((t) => isAllowedLang(t.base));
  const bases = [...new Set(allowedManual.map((t) => t.base))];
  if (bases.length === 1) return { track: allowedManual.find((t) => t.base === bases[0]), spoken: bases[0], conflict };
  if (bases.length === 0) return { reason: 'no_captions_available', spoken: null, conflict };
  return { reason: 'ambiguous_manual_tracks', spoken: null, conflict };
}

// =============================================================================
// STEP 2: sirf ek track download (direct URL + 429 backoff, phir yt-dlp fallback)
// =============================================================================
async function fetchVttDirect(url) {
  let lastStatus = null;
  for (let attempt = 0; attempt < CONFIG.FETCH_RETRIES; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36' },
      signal: AbortSignal.timeout(15000),
    });
    lastStatus = res.status;
    if (res.ok) {
      const body = await res.text();
      if (!body.trimStart().startsWith('WEBVTT')) throw new Error('response is not WEBVTT');
      return body;
    }
    if (res.status === 429 || res.status >= 500) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    throw new Error(`HTTP ${res.status}`);
  }
  throw new Error(`HTTP ${lastStatus} after ${CONFIG.FETCH_RETRIES} retries`);
}

async function downloadViaYtDlp(videoUrl, track, tempPrefix) {
  const outputTemplate = path.join(CONFIG.TEMP_DIR, `${tempPrefix}.%(ext)s`);
  let lastErr = null;
  for (const withClients of [false, true]) {
    try {
      await execFileAsync(
        CONFIG.YTDLP_PATH,
        [
          '--skip-download',
          track.isAutoGenerated ? '--write-auto-subs' : '--write-subs',
          '--sub-langs', track.lang, // SIRF yehi ek track
          '--sub-format', 'vtt',
          '--sleep-subtitles', '2',
          '--retries', '3',
          ...commonArgs(withClients),
          '-o', outputTemplate,
          videoUrl,
        ],
        { timeout: CONFIG.SUB_TIMEOUT_MS }
      );
    } catch (err) {
      lastErr = err;
    }
    const file = fs.readdirSync(CONFIG.TEMP_DIR).find((f) => f.startsWith(tempPrefix) && f.endsWith('.vtt'));
    if (file) return fs.promises.readFile(path.join(CONFIG.TEMP_DIR, file), 'utf8');
  }
  throw new Error(errorSummary(lastErr));
}

async function downloadTrack(videoUrl, track, tempPrefix) {
  if (track.url) {
    try {
      return await fetchVttDirect(track.url);
    } catch (err) {
      console.log(`⚠️ [YT-CAPTIONS] direct caption fetch failed (${err.message}), yt-dlp se try kar rahe hain...`);
    }
  }
  return downloadViaYtDlp(videoUrl, track, tempPrefix);
}

// =============================================================================
// MAIN
// Returns: { decision: 'use_captions' | 'use_whisper', reason, captions, metrics }
// =============================================================================
export async function getYouTubeCaptionsWithDecision(videoUrl) {
  if (!isYouTubeUrl(videoUrl)) {
    return { decision: 'use_whisper', reason: 'not_a_youtube_url', captions: null, metrics: null };
  }

  const tempPrefix = `yt-sub-${Date.now()}-${Math.round(Math.random() * 1e6)}`;

  const fallback = (reason, metrics = null) => {
    console.log(`ℹ️ [YT-CAPTIONS] Using Whisper fallback → reason: ${reason}`);
    return { decision: 'use_whisper', reason, captions: null, metrics };
  };

  try {
    console.log('⚡ [YT-CAPTIONS] Fetching video metadata...');
    let info;
    try {
      info = await fetchVideoInfo(videoUrl);
    } catch (err) {
      return fallback(`metadata_fetch_failed: ${err.message}`);
    }

    if (info.is_live || info.live_status === 'is_upcoming') {
      return fallback('live_or_upcoming_video');
    }

    const picked = chooseTrack(info);
    if (!picked.track) return fallback(picked.reason);

    const { track, spoken, conflict } = picked;
    if (conflict) {
      console.log(`ℹ️ [YT-CAPTIONS] Metadata language aur ASR language alag hain -> ASR (${spoken}) use kar rahe hain.`);
    }
    console.log(
      `⚡ [YT-CAPTIONS] spoken=${spoken}, track=${track.lang} (${track.isAutoGenerated ? 'auto-generated' : 'manual'}) -> downloading only this track`
    );

    let vttContent;
    try {
      vttContent = await downloadTrack(videoUrl, track, tempPrefix);
    } catch (err) {
      return fallback(`caption_download_failed: ${err.message}`);
    }

    const { text, segments } = parseWebVTT(vttContent);
    const quality = evaluateQuality(
      { text, segments },
      { duration: Number(info.duration) || 0, lang: track.base }
    );
    if (!quality.ok) return fallback(quality.reason, quality.metrics);

    const detectedLang = track.base === 'hi' ? 'hindi' : track.base === 'en' ? 'english' : track.base;
    console.log(`✅ [YT-CAPTIONS] Using captions: ${segments.length} segments, ${detectedLang}. 0 CREDITS DEDUCTED!`);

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
        provider: 'youtube-captions', // backend: ZERO credits deduct
      },
    };
  } catch (err) {
    return fallback(`unexpected_error: ${err.message?.split('\n')[0]}`);
  } finally {
    try {
      fs.readdirSync(CONFIG.TEMP_DIR)
        .filter((f) => f.startsWith(tempPrefix))
        .forEach((f) => fs.unlink(path.join(CONFIG.TEMP_DIR, f), () => {}));
    } catch (_) {}
  }
}

// Backward compatible: captions ya null (null => Whisper fallback)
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