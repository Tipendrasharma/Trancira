// File: backend/src/utils/mediaDownloader.js

import { execFile } from "child_process";
import path from "path";
import fs from "fs";
import util from "util";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js";

const execFileAsync = util.promisify(execFile);

/**
 * Downloads ONLY high-bitrate audio from YouTube/Social video URLs
 * Emulates mobile clients (Android/iOS) to bypass "Sign in to confirm you're not a bot"
 */
export async function downloadMediaAudio(videoUrl) {
  const ytDlpPath = process.env.YTDLP_PATH || "yt-dlp";

  const uploadDir = path.resolve("uploads");

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const tempFileId = `dl-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const outputTemplate = path.join(uploadDir, `${tempFileId}.%(ext)s`);

  console.log(
    `📥 [YT-DLP] Downloading audio stream for: ${videoUrl.slice(0, 50)}...`
  );

  // ANTI-BOT BYPASS ARGS (Bypasses YouTube bot verification)
const args = [
  "--ffmpeg-location",
  ffmpegPath,

  "-f",
  "bestaudio[ext=m4a]/bestaudio/best",

  "--audio-quality",
  "0",

  "--no-playlist",
  "--no-warnings",

  "--user-agent",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",

  "-o",
  outputTemplate,

  videoUrl,
];

  try {
    await execFileAsync(ytDlpPath, args, {
      timeout: 180000, // 3 minutes timeout
    });

    const files = fs.readdirSync(uploadDir);
    const downloadedFile = files.find((file) => file.startsWith(tempFileId));

    if (!downloadedFile) {
      throw new Error("Downloaded audio file was not found on disk.");
    }

    const downloadedPath = path.join(uploadDir, downloadedFile);

    console.log(
      `✅ [YT-DLP] Audio stream downloaded successfully: ${downloadedPath}`
    );

    return downloadedPath;
  } catch (err) {
    console.error("❌ [YT-DLP Error]:", err.message);
    throw new Error(
      `YouTube audio extraction failed: ${err.message?.split("\n")[0] || "Bot challenge triggered"}`
    );
  }
}