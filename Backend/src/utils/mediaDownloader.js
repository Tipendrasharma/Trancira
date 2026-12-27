// File: backend/src/utils/mediaDownloader.js

import { execFile } from "child_process";
import path from "path";
import fs from "fs";
import util from "util";
import axios from "axios";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js";

const execFileAsync = util.promisify(execFile);

// Helper: Video ID extraction
function getYouTubeId(url = "") {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i
  );
  return match ? match[1] : null;
}

// Fallback: Piped & Invidious High-Speed Audio Stream Resolvers (Unblocked by YouTube)
// Fallback: Cobalt & Invidious Audio Stream Resolvers (Active & Unblocked)
async function downloadViaStreamGateway(videoId, outputPath) {
  console.log(`⚡ [FALLBACK GATEWAY] Resolving audio stream for ID: ${videoId}...`);

  // 1. Try Cobalt API first
  try {
    const cobaltRes = await axios.post(
      "https://api.cobalt.tools/",
      {
        url: `https://www.youtube.com/watch?v=${videoId}`,
        downloadMode: "audio",
        audioFormat: "mp3",
      },
      {
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        timeout: 12000,
      }
    );

    if (cobaltRes.data?.url) {
      console.log(`✅ [FALLBACK GATEWAY] Audio stream URL acquired from Cobalt!`);
      const writer = fs.createWriteStream(outputPath);
      const streamRes = await axios({
        url: cobaltRes.data.url,
        method: "GET",
        responseType: "stream",
        timeout: 30000,
      });

      return new Promise((resolve, reject) => {
        streamRes.data.pipe(writer);
        writer.on("finish", () => {
          console.log(`✅ [FALLBACK GATEWAY] Audio stream downloaded to: ${outputPath}`);
          resolve(outputPath);
        });
        writer.on("error", (err) => {
          fs.unlink(outputPath, () => {});
          reject(err);
        });
      });
    }
  } catch (cobaltErr) {
    console.log(`⚠️ [COBALT SKIP] Cobalt failed, trying Invidious mirrors...`);
  }

  // 2. Try Invidious Mirror API
  const invidiousInstances = [
    `https://inv.nadeko.net/api/v1/videos/${videoId}`,
    `https://invidious.nerdvpn.de/api/v1/videos/${videoId}`,
  ];

  for (const instance of invidiousInstances) {
    try {
      const res = await axios.get(instance, { timeout: 8000 });
      const formats = res.data?.adaptiveFormats || [];
      const audio = formats.find((f) => f.type?.includes("audio"));

      if (audio?.url) {
        console.log(`✅ [FALLBACK GATEWAY] Audio stream acquired from Invidious!`);
        const writer = fs.createWriteStream(outputPath);
        const streamRes = await axios({
          url: audio.url,
          method: "GET",
          responseType: "stream",
          timeout: 30000,
        });

        return new Promise((resolve, reject) => {
          streamRes.data.pipe(writer);
          writer.on("finish", () => resolve(outputPath));
          writer.on("error", (err) => {
            fs.unlink(outputPath, () => {});
            reject(err);
          });
        });
      }
    } catch (_) {
      // next
    }
  }

  throw new Error("Unable to resolve audio stream from any fallback gateway.");
}

/**
 * Main Downloader:
 * 1. Tries local yt-dlp first
 * 2. If YouTube Bot-Guard blocks Render -> Auto-switches to Fallback Gateway seamlessly
 */
export async function downloadMediaAudio(videoUrl) {
  const uploadDir = path.resolve("uploads");

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const tempFileId = `dl-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const outputTemplate = path.join(uploadDir, `${tempFileId}.%(ext)s`);
  const finalFallbackPath = path.join(uploadDir, `${tempFileId}.m4a`);

  console.log(`📥 [YT-DLP] Downloading audio stream for: ${videoUrl.slice(0, 50)}...`);

  const args = [
    "--ffmpeg-location", ffmpegPath,
    "-f", "ba/ba*",
    "--audio-quality", "0",
    "--no-playlist",
    "--no-warnings",
    "-o", outputTemplate,
  ];

  const rawCookiePath = process.env.YTDLP_COOKIES || "./cookies.txt";
  if (fs.existsSync(rawCookiePath)) {
    args.push("--cookies", rawCookiePath);
  }

  args.push(videoUrl);

  try {
    // 1. First attempt: Native yt-dlp
    await execFileAsync(ytDlpPath, args, { timeout: 40000 });

    const files = fs.readdirSync(uploadDir);
    const downloadedFile = files.find((file) => file.startsWith(tempFileId));

    if (!downloadedFile) {
      throw new Error("Downloaded audio file was not found on disk.");
    }

    const downloadedPath = path.join(uploadDir, downloadedFile);
    console.log(`✅ [YT-DLP] Audio downloaded successfully via native engine: ${downloadedPath}`);
    return downloadedPath;

  } catch (err) {
    console.warn(`⚠️ [YT-DLP BLOCKED] Render IP flagged by YouTube. Activating Fallback Gateway...`);

    // 2. Second attempt: Unblocked Fallback Gateway
    const videoId = getYouTubeId(videoUrl);
    if (!videoId) {
      throw new Error("Invalid YouTube link format.");
    }

    try {
      await downloadViaStreamGateway(videoId, finalFallbackPath);
      return finalFallbackPath;
    } catch (fallbackErr) {
      console.error("❌ [FATAL EXTRACTION ERROR]:", fallbackErr.message);
      throw new Error("YouTube audio extraction failed across all engines.");
    }
  }
}