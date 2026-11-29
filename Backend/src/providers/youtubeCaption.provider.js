// File: backend/src/providers/youtubeCaption.provider.js

import { execFile } from "child_process";
import util from "util";

const execFileAsync = util.promisify(execFile);

// Helper: VTT timestamp to Seconds
function parseVttTimestamp(timestamp) {
  const parts = timestamp.trim().split(":");
  let seconds = 0;
  if (parts.length === 3) {
    seconds += parseFloat(parts[0]) * 3600;
    seconds += parseFloat(parts[1]) * 60;
    seconds += parseFloat(parts[2]);
  } else if (parts.length === 2) {
    seconds += parseFloat(parts[0]) * 60;
    seconds += parseFloat(parts[1]);
  }
  return parseFloat(seconds.toFixed(2)) || 0;
}

// Helper: Parse In-Memory WebVTT text into clean segments
function parseVttContent(vttContent) {
  const lines = vttContent.split(/\r?\n/);
  const segments = [];
  let fullText = "";

  const timeRegex = /((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s*-->\s*((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/;

  let currentStart = null;
  let currentEnd = null;
  let currentText = [];

  for (let line of lines) {
    line = line.trim();

    if (!line || line.startsWith("WEBVTT") || line.startsWith("NOTE") || line.startsWith("Kind:")) {
      continue;
    }

    const match = line.match(timeRegex);
    if (match) {
      if (currentStart !== null && currentText.length > 0) {
        const textStr = currentText.join(" ").replace(/<[^>]*>/g, "").trim();
        if (textStr) {
          segments.push({ start: currentStart, end: currentEnd, text: textStr });
          fullText += textStr + " ";
        }
      }
      currentStart = parseVttTimestamp(match[1]);
      currentEnd = parseVttTimestamp(match[2]);
      currentText = [];
    } else if (currentStart !== null) {
      const cleanLine = line.replace(/<[^>]*>/g, "").trim();
      if (cleanLine && !currentText.includes(cleanLine)) {
        currentText.push(cleanLine);
      }
    }
  }

  if (currentStart !== null && currentText.length > 0) {
    const textStr = currentText.join(" ").replace(/<[^>]*>/g, "").trim();
    if (textStr) {
      segments.push({ start: currentStart, end: currentEnd, text: textStr });
      fullText += textStr + " ";
    }
  }

  return { text: fullText.trim(), segments };
}

// 1. YouTube URL Matcher
export function isYouTubeUrl(url = "") {
  return /youtu\.be|youtube\.com/i.test(url.trim());
}

// 2. Dynamic Smart Caption Extractor (Zero Hardcoding • Pure Original Language)
export async function getYouTubeCaptions(videoUrl) {
  const ytDlpPath = process.env.YTDLP_PATH || "yt-dlp";

  try {
    console.log("🔍 [STEP 1] Inspecting YouTube available subtitle tracks...");

    // Fast Single-Request: Get Video Metadata JSON (Takes ~1 second, zero video download)
    const { stdout } = await execFileAsync(
      ytDlpPath,
      [
        "--dump-single-json",
        "--skip-download",
        "--no-warnings",
        "--extractor-args", "youtube:player_client=android,web",
        videoUrl,
      ],
      { timeout: 20000 }
    );

    const videoMeta = JSON.parse(stdout);
    const manualSubs = videoMeta.subtitles || {};
    const autoSubs = videoMeta.automatic_captions || {};

    const manualLangs = Object.keys(manualSubs).filter((k) => k !== "live_chat");
    const autoLangs = Object.keys(autoSubs).filter((k) => k !== "live_chat");

    let chosenLang = null;
    let chosenTrackFormats = null;

    // RULE 1: Take FIRST ORIGINAL MANUAL language (creator provided)
    // Priority to tracks marked with '-orig' (e.g. ja-orig, hi-orig, fr-orig)
    const origManual = manualLangs.find((k) => k.endsWith("-orig"));
    if (origManual) {
      chosenLang = origManual;
      chosenTrackFormats = manualSubs[origManual];
      console.log(`🎯 Found Creator Original Subtitle: [${chosenLang}]`);
    } else if (manualLangs.length > 0) {
      chosenLang = manualLangs[0];
      chosenTrackFormats = manualSubs[chosenLang];
      console.log(`🎯 Found Creator Manual Subtitle: [${chosenLang}]`);
    }

    // RULE 2: If manual not found -> Take ORIGINAL AUTO CAPTIONS
    if (!chosenLang) {
      const origAuto = autoLangs.find((k) => k.endsWith("-orig"));
      if (origAuto) {
        chosenLang = origAuto;
        chosenTrackFormats = autoSubs[origAuto];
        console.log(`🎯 Found Original Auto-Generated Subtitle: [${chosenLang}]`);
      } else if (autoLangs.length > 0) {
        chosenLang = autoLangs[0];
        chosenTrackFormats = autoSubs[chosenLang];
        console.log(`🎯 Found Auto-Generated Subtitle: [${chosenLang}]`);
      }
    }

    // RULE 3: If no captions exist on YouTube at all -> Fallback to Whisper AI
    if (!chosenLang || !chosenTrackFormats) {
      console.log("ℹ️ No subtitles or auto-captions exist on YouTube. Triggering Whisper AI...");
      return null;
    }

    // Find the VTT or JSON3 format URL directly from metadata
    const vttFormat = chosenTrackFormats.find((f) => f.ext === "vtt") || chosenTrackFormats[0];
    if (!vttFormat?.url) {
      console.log("ℹ️ Subtitle track URL missing. Switching to Whisper AI...");
      return null;
    }

    // RULE 4: Fetch VTT directly in-memory (No file written to disk, Zero 429 block!)
    console.log(`⚡ Fetching [${chosenLang}] subtitle stream in-memory...`);
    const vttRes = await fetch(vttFormat.url, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });
    const vttContent = await vttRes.text();

    const { text, segments } = parseVttContent(vttContent);
    if (!text || segments.length === 0) {
      return null;
    }

    const cleanLanguageName = chosenLang.replace("-orig", "").toLowerCase();
    console.log(`✅ [100% SUCCESS] Extracted ${segments.length} segments in original language: [${cleanLanguageName}]! Zero AI cost!`);

    return {
      text,
      segments,
      language: cleanLanguageName,
      languageProbability: 1.0,
      provider: "youtube-captions",
    };
  } catch (error) {
    console.error("⚠️ Caption inspection error:", error.message?.split("\n")[0]);
    return null; // Triggers Whisper fallback automatically
  }
}