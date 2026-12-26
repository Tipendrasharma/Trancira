import { spawn } from "child_process";
import path from "path";
import { ffmpegPath, ytDlpPath } from "../config/binaries.js"; // (path adjust kar lein)

async function extractAudioFromVideo(videoPath) {
  return new Promise((resolve, reject) => {
    const outputPath = path.join(
  path.dirname(videoPath),
  `${path.parse(videoPath).name}.wav`
);

const ffmpeg = spawn(ffmpegPath, [
  "-i",
  videoPath,

  "-vn",

  "-ar",
  "16000",

  "-ac",
  "1",

  "-c:a",
  "pcm_s16le",

  outputPath,

  "-y",
]);
    let error = "";

    ffmpeg.stderr.on("data", (data) => {
      error += data.toString();
    });

    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(error));
      }
    });
  });
}

export { extractAudioFromVideo };
