import fs from "fs/promises";

import { getTranscriptProvider } from "../providers/provider.factory.js";
import { extractAudioFromVideo } from "../utils/ffmpeg.utils.js";
import { downloadMediaAudio } from "../utils/mediaDownloader.js";

import { preprocessTowav } from '../utils/audioPreprocessor.js';
import { chunkAudioIfNeeded } from '../utils/audioChunker.js';
import { mergeChunkTranscripts } from '../utils/transcriptMerge.js';
import { cleanupFiles } from '../services/cleanup.service.js';
import pLimit from "p-limit";


const MAX_DIRECT_SIZE = 24 * 1024 * 1024;

async function generateTranscript({ file, videoUrl, language, prompt }) {
  let audioPath = null;
  let downloadedAudioPath = null;
  let extractedAudioPath = null;
   
  try {

    console.log("Step 1 : generateTranscript started");
    if (videoUrl) {
      console.log("Step 1 : generateTranscript started");
      downloadedAudioPath = await downloadMediaAudio (videoUrl);
      

      audioPath = downloadedAudioPath;
    } else if (file?.mimetype.startsWith("video/")) {
       console.log("Processing uploaded file...");
      extractedAudioPath = await extractAudioFromVideo(file.path);

      audioPath = extractedAudioPath;
    } else {
      audioPath = file.path;
    }

    const provider = getTranscriptProvider();


    const transcript = await provider.generateTranscript({
      audioPath,
      language,
      prompt,
    });
    console.log("Provider Finished");

    return transcript;
  } finally {
    if (downloadedAudioPath) {
      await fs.unlink(downloadedAudioPath).catch(() => {});
    }

    if (extractedAudioPath) {
      await fs.unlink(extractedAudioPath).catch(() => {});
    }
  }
}
export async function runLargeFileTranscription({ mediaPath, language,provider = "local", prompt }) {

  const stats = await fs.stat(mediaPath);

const isSmallFile = stats.size <= MAX_DIRECT_SIZE;

  const tempFilesToClean = [];

  try {
let audioPath = mediaPath;

if (provider === "local") {

    if (!isSmallFile) {

        console.log("Large media detected. Optimizing audio...");

        audioPath = await preprocessTowav(mediaPath);

        tempFilesToClean.push(audioPath);

    }

}
else {

    console.log("Groq detected -> using original audio.");

}
    

    console.log('📏 [STEP 2] Inspecting audio size & duration...');
    const { isChunked, chunks, totalDuration } = await chunkAudioIfNeeded(audioPath);

    // Track chunk paths for cleanup
    if (isChunked) {
      chunks.forEach((c) => tempFilesToClean.push(c.path));
    }


    let detectedLanguage = language || 'hindi';
    let detectedProbability = 1.0;

   
console.log("provider =>", provider);
    // Loop through chunks (1 chunk if <=24MB, multiple if >24MB)
const providerEngine =
getTranscriptProvider(provider);

const limit = pLimit(
    Number(process.env.TRANSCRIPT_CONCURRENCY || 2)
);

const chunkResults = await Promise.all(
    chunks.map(chunk =>
        limit(async () => {

            console.log(`⚡ Processing ${chunk.path}`);

           const res =
await providerEngine.generateTranscript({

audioPath: chunk.path,

prompt,

});

            console.log(`✅ Finished ${chunk.path}`);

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

chunkResults.sort(
    (a, b) => a.startOffset - b.startOffset
);
detectedLanguage =
    chunkResults[0]?.language || detectedLanguage;

detectedProbability =
    chunkResults[0]?.probability || detectedProbability;

    console.log('🧩 [STEP 3] Merging transcripts & aligning timecode boundaries...');

    const finalMerged = mergeChunkTranscripts(chunkResults);

    return {
      text: finalMerged.text,
      segments: finalMerged.segments,
      language: detectedLanguage,
      languageProbability: detectedProbability,
      duration: totalDuration || 0,
      provider: provider,
    };
  } finally {
    // GUARANTEED CLEANUP: Temp files are deleted immediately
    console.log('🧹 Cleaning up temporary audio chunks...');
    await cleanupFiles(tempFilesToClean);
  }
}

export { generateTranscript };
