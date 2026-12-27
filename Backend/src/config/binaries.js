// File: backend/src/config/binaries.js
import fs from "fs";
import path from "path";
import ffmpegStatic from "ffmpeg-static";

// 1. FFmpeg: ffmpeg-static handle karega
export const ffmpegPath = ffmpegStatic;

// 2. yt-dlp:
// Agar Render par downloaded binary maujood hai, to wo use karega,
// Nahi to aapke laptop ka D: drive wala path lega!
const renderYtDlpPath = path.resolve(process.cwd(), "yt-dlp");

export const ytDlpPath = fs.existsSync(renderYtDlpPath)
  ? renderYtDlpPath
  : process.env.YTDLP_PATH || "yt-dlp";