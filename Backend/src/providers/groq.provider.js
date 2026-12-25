// File: backend/src/providers/groq.provider.js

import fs from "fs";
import Groq from "groq-sdk";

// FIX 1: Add 3-minute timeout to Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  timeout: 180000, // 3 minutes timeout (No more APIConnectionTimeoutError)
});

const generateTranscript = async ({
  audioPath,
  language,
  prompt,
}) => {
  if (!audioPath) {
    throw new Error("Audio path is required.");
  }

  const model = process.env.GROQ_TRANSCRIPT_MODEL || "whisper-large-v3";

  console.log({
    provider: "groq",
    model,
    prompt: prompt || undefined,
  });

  try {
const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(audioPath),
      model,
      response_format: "verbose_json",
      temperature: 0,
      timestamp_granularities: ["segment"],
      // FORCES WHISPER TO PRESERVE ACTUAL SPOKEN VOICE (Hindi in Devanagari, English in English):
      prompt: prompt || "Transcribe the audio verbatim in its original spoken language and script (Hindi in Devanagari, English in English). Do not translate.",
      ...(language && language !== "auto" && { language }),
    });

    return {
      text: transcription.text,
      language: transcription.language,
      duration: transcription.duration,
      segments: transcription.segments,
      provider: "groq",
      model,
      metadata: {
        requestId: transcription?.x_groq?.id || null,
      },
    };
  } catch (error) {
    console.error("Groq Provider Error:", error);

    if (error.status === 401) {
      throw new Error("Invalid Groq API Key.");
    }
    if (error.status === 429) {
      throw new Error("Groq rate limit exceeded.");
    }
    if (error.status === 413) {
      throw new Error("Audio file is too large.");
    }

    throw new Error(error.message || "Failed to generate transcript.");
  }
};

export default {
  generateTranscript,
};