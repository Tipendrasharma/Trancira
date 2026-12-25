// File: backend/src/utils/audioChunker.js

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import util from 'util';

const execFileAsync = util.promisify(execFile);

// Helper: Probes audio duration in seconds
async function getAudioDuration(filePath) {
  const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
  try {
    const { stderr } = await execFileAsync(ffmpegPath, ['-i', filePath], { timeout: 15000 });
    return parseDurationFromStderr(stderr);
  } catch (err) {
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
 * Splits large audio into lightweight 10-minute 64kbps MP3 chunks (~4.5MB each)
 */
export async function chunkAudioIfNeeded(audioPath) {
  const stats = fs.statSync(audioPath);
  const MAX_CHUNK_BYTES = 24 * 1024 * 1024; // 24 MB safe threshold

  // Case 1: <= 24MB (Direct single chunk)
  if (stats.size <= MAX_CHUNK_BYTES) {
    const duration = await getAudioDuration(audioPath);
    return {
      isChunked: false,
      chunks: [{ path: audioPath, startOffset: 0, duration }],
    };
  }

  // Case 2: > 24MB (Chunking required)
  console.log(`📦 File size is ${(stats.size / (1024 * 1024)).toFixed(2)} MB (>24MB). Starting intelligent chunking...`);
  
  const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
  const uploadDir = path.dirname(audioPath);
  const totalDuration = await getAudioDuration(audioPath);

  const CHUNK_WINDOW = 600; // 10 minutes (600 seconds)
  const OVERLAP_WINDOW = 10; // 10 seconds overlap
  const chunks = [];

  let start = 0;
  let chunkIndex = 0;

  while (start < totalDuration) {
    const chunkDuration = Math.min(CHUNK_WINDOW, totalDuration - start);
    // FIX 1: Chunks are saved as lightweight .mp3 (NOT uncompressed .wav!)
    const chunkPath = path.join(uploadDir, `chunk-${Date.now()}-${chunkIndex}.mp3`);

    // FIX 2: Re-encode to 16kHz Mono 64k MP3 (Creates tiny ~4.5MB files, zero ENOENT!)
    await execFileAsync(ffmpegPath, [
      '-y',
      '-ss', start.toString(),
      '-t', chunkDuration.toString(),
      '-i', audioPath,
      '-vn',
      '-ac', '1',
      '-ar', '16000',
      '-c:a', 'libmp3lame',
      '-b:a', '64k',
      chunkPath,
    ], { timeout: 60000 });

    // Ensure file exists and is not empty before adding
    if (fs.existsSync(chunkPath) && fs.statSync(chunkPath).size > 1000) {
      chunks.push({
        path: chunkPath,
        startOffset: start,
        duration: chunkDuration,
        index: chunkIndex,
      });
    }

    chunkIndex++;
    start += CHUNK_WINDOW - OVERLAP_WINDOW;
  }

  console.log(`🧩 Successfully created ${chunks.length} clean MP3 chunks.`);
  return {
    isChunked: true,
    chunks,
    totalDuration,
  };
}