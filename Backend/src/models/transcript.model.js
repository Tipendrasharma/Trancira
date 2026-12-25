import mongoose from "mongoose";

const transcriptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      trim: true,
      default: function () {
        return this.originalFileName || "Untitled Transcript";
      },
    },

    originalFileName: {
      type: String,
      required: true,
      trim: true,
    },

    // 2. YouTube Channel / Creator Name
    channelName: {
      type: String,
      default: null,
    },

    // 3. HD Thumbnail URL
    thumbnail: {
      type: String,
      default: null,
    },

    // 4. Extracted YouTube Video ID
    videoId: {
      type: String,
      default: null,
    },

    // 5. Source Information
    sourceUrl: {
      type: String,
      default: null,
    },

    source: {
      type: String,
      enum: ["audio-file", "video-file", "video-url"],
      required: true,
    },

    provider: {
      type: String,
      required: true,
    },

    language: {
      type: String,
      required: true,
    },

    languageProbability: {
      type: Number,
    },

    transcript: {
      type: String,
      required: true,
    },

    segments: [
      {
        start: Number,
        end: Number,
        text: String,
      },
    ],

    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "completed",
    },
  },
  {
    timestamps: true,
  },
);

// =========================================================================
// STEP 1: ENTERPRISE COMPOUND INDEXES (WiredTiger Cache Optimization)
// =========================================================================

// 1. History Query Speedup: User ke saare transcripts newest first fetch karne ke liye
transcriptSchema.index({ user: 1, createdAt: -1 });

// 2. Source Filter Speedup: YouTube vs Audio Files filtering ke liye
transcriptSchema.index({ user: 1, source: 1, createdAt: -1 });

// 3. Status Filter Speedup: Processing / Completed records filter karne ke liye
transcriptSchema.index({ user: 1, status: 1 });

const Transcript = mongoose.model("Transcript", transcriptSchema);

export default Transcript;
