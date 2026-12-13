// File: backend/src/utils/audioChunker.js

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import util from 'util';

const execFileAsync = util.promisify(execFile);

// Helper: Probes audio duration in seconds using FFmpeg banner output
async function getAudioDuration(filePath) {
  const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
  try {
    const { stderr } = await execFileAsync(ffmpegPath, ['-i', filePath], { timeout: 15000 });
    return parseDurationFromStderr(stderr);
  } catch (err) {
    // FFmpeg outputs info to stderr and exits with 1 when no output file is provided
    if (err.stderr) {
      return parseDurationFromStderr(err.stderr);
    }
    throw new Error('Unable to determine audio duration.');
  }
}

function parseDurationFromStderr(stderr) {
  const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/);
  if (match) {
    const hours = parseFloat(match[1]);
    const minutes = parseFloat(match[2]);
    const seconds = parseFloat(match[3]);
    return hours * 3600 + minutes * 60 + seconds;
  }
  return 0;
}

/**
 * Checks file size and splits into 10-minute chunks with 10s overlap if > 24MB
 */
export async function chunkAudioIfNeeded(audioPath) {
  const stats = fs.statSync(audioPath);
  const MAX_CHUNK_BYTES = 24 * 1024 * 1024; // 24 MB safe threshold (Groq limit is 25MB)

  // CASE 1: File is <= 24MB -> No chunking needed!
  if (stats.size <= MAX_CHUNK_BYTES) {
    const duration = await getAudioDuration(audioPath);
    return {
      isChunked: false,
      chunks: [{ path: audioPath, startOffset: 0, duration }],
    };
  }

  // CASE 2: File is > 24MB -> Split into 10-minute chunks with 10s overlap
  console.log(`📦 File size is ${(stats.size / (1024 * 1024)).toFixed(2)} MB (>24MB). Starting intelligent chunking...`);
  
  const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
  const uploadDir = path.dirname(audioPath);
  const totalDuration = await getAudioDuration(audioPath);

  const CHUNK_WINDOW = 600; // 10 minutes (600 seconds)
  const OVERLAP_WINDOW = 10; // 10 seconds overlap to prevent cutting words mid-sentence
  const chunks = [];

  let start = 0;
  let chunkIndex = 0;

  while (start < totalDuration) {
    const chunkDuration = Math.min(CHUNK_WINDOW, totalDuration - start);
    const chunkPath = path.join(uploadDir, `chunk-${Date.now()}-${chunkIndex}.wav`);

    // High-speed stream copy without re-encoding (-c copy)
    await execFileAsync(ffmpegPath, [
      '-y',
      '-ss', start.toString(),
      '-t', chunkDuration.toString(),
      '-i', audioPath,
      '-c', 'copy',
      chunkPath,
    ]);

    chunks.push({
      path: chunkPath,
      startOffset: start,
      duration: chunkDuration,
      index: chunkIndex,
    });

    chunkIndex++;
    // Advance with 10-second overlap
    start += CHUNK_WINDOW - OVERLAP_WINDOW;
  }

  console.log(`🧩 Successfully split audio into ${chunks.length} overlapping chunks.`);
  return {
    isChunked: true,
    chunks,
    totalDuration,
  };
}