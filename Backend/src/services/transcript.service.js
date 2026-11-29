import Transcript from "../models/transcript.model.js";
import fs from "fs/promises";
import mongoose from "mongoose";
import { generateTranscript } from "../services/transcript.engine.js";
import { generateSRT, generateVTT } from "../utils/subtitle.utils.js";
import { isYouTubeUrl, getYouTubeCaptions } from "../providers/youtubeCaption.provider.js";

async function generateTranscriptService({ file, body, user }) {
  try {
    if (!file && !body.videoUrl) {
      throw new Error("Please upload a file or provide a video URL.");
    }
    if (file) {
   const transcriptData = await generateTranscript({
    file,
    videoUrl: null,
    language: body.language,
    prompt: body.prompt,
});

      const transcript = await Transcript.create({
        user: user.id,
        originalFileName: file.originalname,
        source: file.mimetype.startsWith("video/")
          ? "video-file"
          : "audio-file",
        provider: transcriptData.provider,
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      return {
        success: true,
        transcript,
      };
    }

  if (body.videoUrl) {
      let transcriptData = null;

      // =========================================================================
      // STEP 1: HYBRID PIPELINE - TRY FAST CAPTION EXTRACTION (1-2s, ₹0 COST)
      // =========================================================================
      if (isYouTubeUrl(body.videoUrl)) {
        console.log("⚡ Checking for existing YouTube captions...");
        transcriptData = await getYouTubeCaptions(body.videoUrl);
        if (transcriptData) {
          console.log("✅ Captions found! Transcribed in 1 second via YouTube Captions.");
        }
      }

      // =========================================================================
      // STEP 2: FALLBACK - AGAR CAPTIONS NAHI HAIN TO WHISPER AI CHALAYEIN
      // =========================================================================
      if (!transcriptData) {
        console.log("🎙️ No captions available. Triggering Groq Whisper AI...");
        transcriptData = await generateTranscript({
          file: null,
          videoUrl: body.videoUrl,
          language: body.language,
          prompt: body.prompt,
        });
      }

      // =========================================================================
      // STEP 3: NORMALIZE & SAVE IN MONGODB (Exact same schema)
      // =========================================================================
      const transcript = await Transcript.create({
        user: user.id || user._id,
        originalFileName: body.videoUrl,
        source: "video-url",
        provider: transcriptData.provider, // "youtube-captions" ya "groq"
        language: transcriptData.language,
        languageProbability: transcriptData.languageProbability,
        transcript: transcriptData.text,
        segments: transcriptData.segments,
      });

      return {
        success: true,
        transcript,
      };
    }
  } finally {
    if (file?.path) {
      await fs.unlink(file.path).catch(() => {});
    }
  }
}

 async function getTranscriptHistoryService(user) {
  const userId = user.id || user._id;

  return await Transcript.find({ user: userId })
    .select("-segments")           
    .sort({ createdAt: -1 })       
    .lean();    
}                   
async function getTranscriptByIdService(transcriptId, user) {
  const transcript = await Transcript.findOne({
    _id: transcriptId,

    user: user.id,
  });

  if (!transcript) {
    throw new Error("Transcript not found.");
  }

  return {
    success: true,

    transcript,
  };
}
async function deleteTranscriptService(transcriptId, user) {
  const transcript = await Transcript.findOne({
    _id: transcriptId,

    user: user.id,
  });

  if (!transcript) {
    throw new Error("Transcript not found.");
  }

  await transcript.deleteOne();

  return {
    success: true,

    message: "Transcript deleted successfully.",
  };
}

async function downloadTranscriptService({
  transcriptId,

  format,

  user,
}) {
  if (!mongoose.Types.ObjectId.isValid(transcriptId)) {
    throw new Error("Invalid transcript ID.");
  }

  const transcript = await Transcript.findOne({
    _id: transcriptId,

    user: user.id,
  });

  if (!transcript) {
    throw new Error("Transcript not found.");
  }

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

 async function searchTranscriptService({ search, user }) {
  const userId = user.id || user._id;

  if (!search || !search.trim()) {
    return await getTranscriptHistoryService(user);
  }

  const cleanQuery = search.trim();

  return await Transcript.find({
    user: userId,
    $or: [
      { originalFileName: { $regex: cleanQuery, $options: "i" } },
      { transcript: { $regex: cleanQuery, $options: "i" } },
    ],
  })
    .select("-segments")           // Exclude heavy segments
    .sort({ createdAt: -1 })       // Index aligned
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
