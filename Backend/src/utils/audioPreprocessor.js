import { execFile } from "child_process";
import path from "path";
import util from "util";
import fs from "fs/promises";
import ffprobe from "ffprobe";
import ffprobeStatic from "ffprobe-static";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js"; // (path adjust kar lein)

const execFileAsync = util.promisify(execFile);

async function isAlreadyOptimized(inputPath) {

    const info = await ffprobe(inputPath, {
        path: ffprobeStatic.path,
    });

    const stream = info.streams.find(s => s.codec_type === "audio");

    if (!stream) return false;

    return (
        stream.sample_rate === "16000" &&
        stream.channels === 1
    );
}

export async function preprocessTowav(inputPath) {
  const alreadyOptimized = await isAlreadyOptimized(inputPath);

if (alreadyOptimized) {

    console.log("✅ Audio already optimized.");

    return inputPath;

}

  const ext = path.extname(inputPath).toLowerCase();

  // Already audio → Skip FFmpeg completely



const outputPath = path.join(
    path.dirname(inputPath),
    `audio-${Date.now()}.wav`
);

await execFileAsync(ffmpegPath, [
    "-y",

    "-i",
    inputPath,

    "-vn",

    "-ac",
    "1",

    "-ar",
    "16000",

    "-c:a",
    "pcm_s16le",

    outputPath,
]);

  return outputPath;
}
