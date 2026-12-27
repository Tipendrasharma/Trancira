// File: backend/src/utils/mediaDownloader.js

import { execFile } from "child_process";
import path from "path";
import fs from "fs";
import util from "util";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js";

const execFileAsync = util.promisify(execFile);

export async function downloadMediaAudio(videoUrl) {
  const uploadDir = path.resolve("uploads");

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  // 1. Cookie Inspection & Diagnostic
  const rawCookiePath = process.env.YTDLP_COOKIES || "./cookies.txt";
  let activeCookiePath = null;

  if (fs.existsSync(rawCookiePath)) {
    activeCookiePath = path.join(uploadDir, "active_cookies.txt");
    try {
      fs.copyFileSync(rawCookiePath, activeCookiePath);
      const stat = fs.statSync(activeCookiePath);
      const firstLine = fs.readFileSync(activeCookiePath, 'utf8').split('\n')[0];
      console.log(`🔍 [COOKIE CHECK] Size: ${stat.size} bytes | Format Header: "${firstLine.slice(0, 35)}"`);
    } catch (err) {
      console.error(`⚠️ [COOKIE COPY ERROR]:`, err.message);
      activeCookiePath = null;
    }
  } else {
    console.log(`⚠️ [COOKIE CHECK] Cookie file not found at: ${rawCookiePath}`);
  }

  const tempFileId = `dl-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const outputTemplate = path.join(uploadDir, `${tempFileId}.%(ext)s`);

  console.log(`📥 [YT-DLP] Downloading audio stream for: ${videoUrl.slice(0, 50)}...`);

 // File: backend/src/utils/mediaDownloader.js

  // Natural Web Args (Desktop Chrome cookies ke sath 100% match karta hai)
  const args = [
    "--ffmpeg-location", ffmpegPath,
    "-f", "ba/ba*",
    "--audio-quality", "0",
    "--no-playlist",
    "--no-warnings",
    // Clean user-agent matching Chrome cookie
    "--user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "-o", outputTemplate,
  ];

  if (activeCookiePath && fs.existsSync(activeCookiePath)) {
    args.push("--cookies", activeCookiePath);
  }

  args.push(videoUrl);

  try {
    await execFileAsync(ytDlpPath, args, {
      timeout: 180000,
    });

    const files = fs.readdirSync(uploadDir);
    const downloadedFile = files.find((file) => file.startsWith(tempFileId));

    if (!downloadedFile) {
      throw new Error("Downloaded audio file was not found on disk.");
    }

    const downloadedPath = path.join(uploadDir, downloadedFile);
    console.log(`✅ [YT-DLP] Audio downloaded successfully: ${downloadedPath}`);
    return downloadedPath;
  } catch (err) {
    console.error("❌ [YT-DLP Error]:", err.message);
    throw new Error(`YouTube extraction failed: ${err.message?.split("\n")[0]}`);
  }
}