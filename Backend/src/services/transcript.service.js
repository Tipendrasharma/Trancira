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
import User from "../models/user.model.js";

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
// File: backend/src/services/transcript.service.js
// generateTranscriptService ke andar:

async function generateTranscriptService({ file, body, user }) {
  let downloadedAudioPath = null;
  const requestedProvider = body.provider || 'groq'; // 'local' (Free) vs 'groq' (Pro)

  // 1. CHECK CREDITS BEFORE RUNNING (If Pro Turbo is requested)
  const userId = user.id || user._id;
  const userDoc = await User.findById(userId);

  if (requestedProvider === 'groq') {
    const available = userDoc?.credits?.remainingMinutes || 0;
    if (available <= 0) {
      throw new Error("Your credits are exhausted. Please upgrade to Pro or switch to the Free Engine.");
    }
  }

  try {
    if (!file && !body.videoUrl) {
      throw new Error("Please upload a file or provide a video URL.");
    }

    // CASE 1: LOCAL FILE UPLOAD
    if (file) {
      const transcriptData = await runLargeFileTranscription({
        mediaPath: file.path,
        language: body.language,
        provider: requestedProvider,
        prompt: body.prompt,
      });

      const transcript = await Transcript.create({
        user: userId,
        title: file.originalname || "Uploaded Media",
        originalFileName: file.originalname || "Uploaded Media",
        source: file.mimetype?.startsWith("video/") ? "video-file" : "audio-file",
        provider: transcriptData.provider,
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      // DEDUCT ONLY IF PRO/GROQ IS USED! (Free = 0 deduct)
      if (requestedProvider === 'groq') {
        await deductUserCredits({
          user,
          durationSeconds: transcriptData.duration,
          transcriptId: transcript._id,
          fileName: file.originalname,
        });
      } else {
        console.log("🆓 Free Engine used. Zero credits deducted!");
      }

      return { success: true, transcript };
    }

    // CASE 2: VIDEO URL (YouTube, Insta, FB, TikTok)
    if (body.videoUrl) {
      let transcriptData = null;

      // YouTube Captions (Always 1s, ₹0 Cost)
      if (isYouTubeUrl(body.videoUrl)) {
        transcriptData = await getYouTubeCaptions(body.videoUrl);
      }

      // Fallback
      if (!transcriptData) {
        downloadedAudioPath = await downloadMediaAudio(body.videoUrl);
        transcriptData = await runLargeFileTranscription({
          mediaPath: downloadedAudioPath,
          language: body.language,
          provider: requestedProvider,
          prompt: body.prompt,
        });
      }

      const finalTitle = body.title || body.videoUrl;

      const transcript = await Transcript.create({
        user: userId,
        title: finalTitle,
        originalFileName: finalTitle,
        sourceUrl: body.videoUrl,
        source: "video-url",
        provider: transcriptData.provider,
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      // Deduct only if Groq was actually used (Captions = Free)
      if (requestedProvider === 'groq' && transcriptData.provider !== 'youtube-captions') {
        await deductUserCredits({
          user,
          durationSeconds: transcriptData.duration || 60,
          transcriptId: transcript._id,
          fileName: body.videoUrl,
        });
      } else {
        console.log("⚡ Zero credits deducted (Free Engine or YouTube Captions used).");
      }

      return { success: true, transcript };
    }
  } finally {
    if (file?.path) await fs.unlink(file.path).catch(() => {});
    if (downloadedAudioPath) await fs.unlink(downloadedAudioPath).catch(() => {});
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
