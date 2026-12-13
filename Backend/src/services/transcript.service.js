// File: backend/src/services/transcript.service.js

import Transcript from "../models/transcript.model.js";
import fs from "fs/promises";
import mongoose from "mongoose";
import { runLargeFileTranscription } from "./transcript.engine.js";
import { downloadMediaAudio } from "../utils/mediaDownloader.js";
import { generateSRT, generateVTT } from "../utils/subtitle.utils.js";
import {
  isYouTubeUrl,
  getYouTubeCaptions,
} from "../providers/youtubeCaption.provider.js";

import CreditEngine from "./creditEngine.service.js";

// Reusable Credit Deduction
// ============================================================================
// CREDIT DEDUCTION (Production)
// ============================================================================

async function deductUserCredits({
  user,
  durationSeconds,
  transcriptId,
  fileName,
}) {
  try {
    const userId = user.id || user._id;

    const minutes = Math.max(1, Math.ceil((durationSeconds || 60) / 60));

    await CreditEngine.deductCredits(userId, minutes);

    console.log(`📉 ${minutes} minute(s) deducted from user ${userId}`);
  } catch (error) {
    console.error("Credit deduction failed:", error.message);
    throw error;
  }
}
// MAIN TRANSCRIPTION SERVICE
async function generateTranscriptService({ file, body, user }) {
console.log("Submitting...");
  let downloadedAudioPath = null;


  try {
    if (!file && !body.videoUrl) {
      throw new Error("Please upload a file or provide a video URL.");
    }

    // =========================================================================
    // CASE 1: USER UPLOADS LOCAL FILE (MP4, MP3, WAV up to 500MB)
    // =========================================================================
    if (file) {
      console.log(`📁 Processing uploaded file: ${file.originalname}`);

      // Master Pipeline: Preprocess -> Auto-chunk if >24MB -> Groq -> Merge
const mediaPath = file.path;

const transcriptData = await runLargeFileTranscription({
    mediaPath,
    provider: body.provider || "local",
    prompt: body.prompt,
});

      const transcript = await Transcript.create({
        user: user.id || user._id,
        originalFileName: file.originalname,
        source: file.mimetype?.startsWith("video/")
          ? "video-file"
          : "audio-file",
        provider: transcriptData.provider,
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      await deductUserCredits({
        user,
        durationSeconds: transcriptData.duration,
        transcriptId: transcript._id,
        fileName: file.originalname,
      });

      return { success: true, transcript };
    }

    // =========================================================================
    // CASE 2: USER PROVIDES VIDEO URL (YouTube, Instagram, Facebook, TikTok)
    // =========================================================================
    if (body.videoUrl) {
      let transcriptData = null;

      // STEP 1: Try Fast Caption Extraction for YouTube (1-2s, ₹0 Cost)
      if (isYouTubeUrl(body.videoUrl)) {
        console.log("⚡ Checking for existing YouTube captions...");
        transcriptData = await getYouTubeCaptions(body.videoUrl);
        if (transcriptData) {
          console.log(
            "✅ Captions found! Transcribed in 1 second via YouTube Captions.",
          );
        }
      }

      // STEP 2: FALLBACK (Download audio -> runLargeFileTranscription -> Groq)
      if (!transcriptData) {
        console.log("🎙️ No captions available. Downloading audio track...");

        // Download Audio Track via yt-dlp to local temporary MP3
        downloadedAudioPath = await downloadMediaAudio(body.videoUrl);

        // Send local audio file to Master Pipeline (Auto-chunks if >24MB!)
        console.log(
          "⚙️ Running downloaded audio through Master Transcription Engine...",
        );
        transcriptData = await runLargeFileTranscription({
          mediaPath:downloadedAudioPath,
          provider: body.provider || "local",
          prompt: body.prompt,
        });
      }

      // STEP 3: Normalize and Save to MongoDB
      const transcript = await Transcript.create({
        user: user.id || user._id,
        originalFileName: body.videoUrl,
        source: "video-url",
        provider: transcriptData.provider,
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      await deductUserCredits({
        user,
        durationSeconds: transcriptData.duration || 120,
        transcriptId: transcript._id,
        fileName: body.videoUrl,
      });

      return { success: true, transcript };
    }
  } finally {
    // GUARANTEED CLEANUP: Dono temporary files delete hongi
    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }
    if (downloadedAudioPath) {
      await fs.unlink(downloadedAudioPath).catch(() => {});
      console.log("🧹 Cleaned up temporary downloaded YouTube audio.");
    }
  }
}

// History Service
async function getTranscriptHistoryService(user) {
  const userId = user.id || user._id;
  return await Transcript.find({ user: userId })
    .select("-segments")
    .sort({ createdAt: -1 })
    .lean();
}

// Get By ID Service
async function getTranscriptByIdService(transcriptId, user) {
  const userId = user.id || user._id;
  const transcript = await Transcript.findOne({
    _id: transcriptId,
    user: userId,
  }).lean();
  if (!transcript) throw new Error("Transcript not found.");
  return { success: true, transcript };
}

// Delete Service
async function deleteTranscriptService(transcriptId, user) {
  const userId = user.id || user._id;
  const transcript = await Transcript.findOne({
    _id: transcriptId,
    user: userId,
  });
  if (!transcript) throw new Error("Transcript not found.");
  await transcript.deleteOne();
  return { success: true, message: "Transcript deleted successfully." };
}

// Download Service (.TXT, .SRT, .VTT)
async function downloadTranscriptService({ transcriptId, format, user }) {
  if (!mongoose.Types.ObjectId.isValid(transcriptId)) {
    throw new Error("Invalid transcript ID.");
  }
  const userId = user.id || user._id;
  const transcript = await Transcript.findOne({
    _id: transcriptId,
    user: userId,
  }).lean();
  if (!transcript) throw new Error("Transcript not found.");

  switch (format) {
    case "txt":
      return {
        fileName: "transcript.txt",
        contentType: "text/plain",
        content: transcript.transcript,
      };
    case "srt":
      return {
        fileName: "transcript.srt",
        contentType: "application/x-subrip",
        content: generateSRT(transcript.segments),
      };
    case "vtt":
      return {
        fileName: "transcript.vtt",
        contentType: "text/vtt",
        content: generateVTT(transcript.segments),
      };
    default:
      throw new Error("Unsupported download format.");
  }
}

// Search Service
async function searchTranscriptService({ search, user }) {
  const userId = user.id || user._id;
  if (!search || !search.trim()) return await getTranscriptHistoryService(user);

  const cleanQuery = search.trim();
  return await Transcript.find({
    user: userId,
    $or: [
      { originalFileName: { $regex: cleanQuery, $options: "i" } },
      { transcript: { $regex: cleanQuery, $options: "i" } },
    ],
  })
    .select("-segments")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}

export {
  generateTranscriptService,
  getTranscriptHistoryService,
  getTranscriptByIdService,
  deleteTranscriptService,
  downloadTranscriptService,
  generateSRT,
  generateVTT,
  searchTranscriptService,
};
