// File: backend/src/services/transcript.engine.js

import fs from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import util from "util";
import { getTranscriptProvider } from "../providers/provider.factory.js";
import { chunkAudioIfNeeded } from "../utils/audioChunker.js";
import { mergeChunkTranscripts } from "../utils/transcriptMerge.js";
import { cleanupFiles } from "./cleanup.service.js";
import pLimit from "p-limit";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js"; // (path adjust kar lein)

const execFileAsync = util.promisify(execFile);
const MAX_DIRECT_SIZE = 24 * 1024 * 1024; // 24MB Groq limit

// Fast Audio Extractor to 64k Mono MP3 (40 mins video becomes just ~18MB!)
async function extractLightweightAudio(inputPath) {
  const uploadDir = path.dirname(inputPath);
  const outputPath = path.join(uploadDir, `fast-audio-${Date.now()}-${Math.round(Math.random() * 1e6)}.mp3`);

  await execFileAsync(ffmpegPath, [
    "-y",
    "-i", inputPath,
    "-vn",
    "-ac", "1",
    "-ar", "16000",
    "-c:a", "libmp3lame",
    "-b:a", "64k",
    outputPath,
  ], { timeout: 120000 });

  return outputPath;
}

export async function runLargeFileTranscription({ mediaPath, language, provider = "groq", prompt }) {
  const tempFilesToClean = [];

  try {
    console.log("⚡ [TURBO 1] Extracting optimized 64kbps MP3 audio...");
    // Step 1: Extract lightweight audio first
    const compressedAudioPath = await extractLightweightAudio(mediaPath);
    tempFilesToClean.push(compressedAudioPath);

    const stats = await fs.stat(compressedAudioPath);
    console.log(`📏 [TURBO 2] Audio size is ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);

    const providerEngine = getTranscriptProvider(provider);

    // =========================================================================
    // CASE A: Audio is <= 24MB (Covers 95% of videos up to 45 mins!)
    // SINGLE SHOT GROQ CALL -> Takes only 2 to 4 SECONDS!
    // =========================================================================
    if (stats.size <= MAX_DIRECT_SIZE) {
      console.log(`🚀 [INSTANT] Audio is <= 24MB! Calling Groq Turbo in a SINGLE 3-SECOND SHOT...`);
      
      const res = await providerEngine.generateTranscript({
        audioPath: compressedAudioPath,
        language,
        prompt,
      });

      return {
        text: res.text,
        segments: res.segments,
        language: res.language || language || "hindi",
        languageProbability: res.languageProbability || 1.0,
        duration: res.duration || 0,
        provider: provider,
      };
    }

    // =========================================================================
    // CASE B: Audio is > 24MB (Only for 1+ Hour massive videos)
    // Runs Parallel Chunks with pLimit(4)
    // =========================================================================
    console.log("🧩 Audio > 24MB. Running high-speed parallel chunking...");
    const { chunks, totalDuration } = await chunkAudioIfNeeded(compressedAudioPath);
    chunks.forEach((c) => tempFilesToClean.push(c.path));

    const limit = pLimit(4); // 4 chunks parallel for ultra-speed

    const chunkResults = await Promise.all(
      chunks.map((chunk) =>
        limit(async () => {
          console.log(`⚡ Parallel processing chunk: ${chunk.path}`);
          const res = await providerEngine.generateTranscript({
            audioPath: chunk.path,
            language,
            prompt,
          });

          return {
            text: res.text,
            segments: res.segments,
            startOffset: chunk.startOffset,
            language: res.language,
            probability: res.languageProbability,
          };
        })
      )
    );

    chunkResults.sort((a, b) => a.startOffset - b.startOffset);
    const finalMerged = mergeChunkTranscripts(chunkResults);

    return {
      text: finalMerged.text,
      segments: finalMerged.segments,
      language: chunkResults[0]?.language || language || "hindi",
      languageProbability: chunkResults[0]?.probability || 1.0,
      duration: totalDuration || 0,
      provider: provider,
    };
  } finally {
    await cleanupFiles(tempFilesToClean);
  }
}