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

  // 1. Read-Only Fix: /etc/secrets/cookies.txt ko writable uploads folder me copy karein
  const rawCookiePath = process.env.YTDLP_COOKIES || "./cookies.txt";
  let activeCookiePath = null;

  if (fs.existsSync(rawCookiePath)) {
    activeCookiePath = path.join(uploadDir, "active_cookies.txt");
    try {
      fs.copyFileSync(rawCookiePath, activeCookiePath);
    } catch (_) {
      activeCookiePath = rawCookiePath;
    }
  }

  const tempFileId = `dl-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const outputTemplate = path.join(uploadDir, `${tempFileId}.%(ext)s`);

  console.log(
    `📥 [YT-DLP] Downloading audio stream for: ${videoUrl.slice(0, 50)}...`
  );


  const args = [
    "--ffmpeg-location", ffmpegPath,
    "-f", "ba/ba*",
    "--audio-quality", "0",
    "--no-playlist",
    "--no-warnings",
    
    // 👇 SMART TV & MOBILE WEB CLIENT (0% Bot Challenge & 100% Player extraction):
    "--extractor-args", "youtube:player_client=mweb,tv_embedded",
    
    "-o", outputTemplate,
  ];

  // Cookies pass karein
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