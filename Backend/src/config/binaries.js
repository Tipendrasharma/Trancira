// File: backend/src/config/binaries.js
import ffmpegStatic from "ffmpeg-static";

// 1. FFmpeg ke liye: ffmpeg-static (Zero path issues, 100% stable)
export const ffmpegPath = ffmpegStatic;

// 2. yt-dlp ke liye: Aapke laptop par D:/yt-dlp/yt-dlp.exe chalega, 
// aur Render production par 'yt-dlp' chalega
export const ytDlpPath = process.env.YTDLP_PATH || "yt-dlp";