// File: backend/src/utils/mediaDownloader.js

import { execFile } from "child_process";
import path from "path";
import fs from "fs";
import util from "util";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js"; // 👈 Upar import already hai

const execFileAsync = util.promisify(execFile);

export async function downloadMediaAudio(videoUrl) {
  // ❌ YAHAN JO 'const ytDlpPath = ...' THA, US LINE KO HATA DIYA!

  const uploadDir = path.resolve("uploads");

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const tempFileId = `dl-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
  const outputTemplate = path.join(uploadDir, `${tempFileId}.%(ext)s`);

  console.log(
    `📥 [YT-DLP] Downloading audio stream for: ${videoUrl.slice(0, 50)}...`
  );

  const args = [
    "--ffmpeg-location", ffmpegPath,
    "--extractor-args", "youtube:player_client=ios,android",
    "-f", "ba/ba*",
    "--audio-quality", "0",
    "--no-playlist",
    "--no-warnings",
    "-o", outputTemplate,
  ];

  // 👇 YEH 3 LINES ADD KAREIN: Render Cookies check
  const cookiePath = process.env.YTDLP_COOKIES || "./cookies.txt";
  if (fs.existsSync(cookiePath)) {
    args.push("--cookies", cookiePath);
    console.log(`🍪 [YT-DLP] Using authenticated cookies from: ${cookiePath}`);
  }

  args.push(videoUrl);


  try {
    // 👇 Ab ye seedha upar wale binaries.js ke path ko use karega!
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