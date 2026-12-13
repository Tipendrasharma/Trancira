// File: backend/src/utils/mediaDownloader.js

import { execFile } from "child_process";
import path from "path";
import fs from "fs";
import util from "util";

const execFileAsync = util.promisify(execFile);

/**
 * Downloads ONLY the high-bitrate audio track from any video URL (YouTube, Insta, FB, TikTok)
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
    `📥 [YT-DLP] Downloading high-bitrate audio stream for: ${videoUrl.slice(0, 50)}...`,
  );

  // Download ONLY the best audio and convert to lightweight MP3
  await execFileAsync(
    ytDlpPath,
    [
      "--ffmpeg-location",
      process.env.FFMPEG_PATH,
      "-f",
"bestaudio[ext=m4a]/bestaudio",
      "--audio-quality",
      "0",

      "--no-playlist",
      "--ignore-errors",
      "--no-warnings",

      "-o",
      outputTemplate,

      videoUrl,
    ],
    {
      timeout: 180000,
    },
  );
 const files = fs.readdirSync(uploadDir);

const downloadedFile = files.find((file) =>
    file.startsWith(tempFileId)
);

if (!downloadedFile) {
    throw new Error("Downloaded audio not found.");
}

const downloadedPath = path.join(
    uploadDir,
    downloadedFile
);

console.log(
    `✅ [YT-DLP] Audio stream downloaded successfully: ${downloadedPath}`
);

return downloadedPath;

  if (!fs.existsSync(downloadedPath)) {
    throw new Error("Failed to extract audio track from provided video URL.");
  }

  console.log(
    `✅ [YT-DLP] Audio stream downloaded successfully: ${downloadedPath}`,
  );
  return downloadedPath;
}
