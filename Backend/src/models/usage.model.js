// File: backend/src/models/usage.model.js

import mongoose from "mongoose";

const usageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    transcript: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transcript",
      default: null,
    },

    type: {
      type: String,
      enum: ["monthly_allocation", "payg_purchase", "deduction", "bonus", "refund"],
      required: true,
    },

    minutes: {
      type: Number,
      required: true,
    },

    balanceBefore: {
      type: Number,
      required: true,
    },

    balanceAfter: {
      type: Number,
      required: true,
    },

    description: {
      type: String,
      default: "",
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Fast Audit Query: User ke latest usage events
usageSchema.index({ user: 1, createdAt: -1 });

const Usage = mongoose.model("Usage", usageSchema);

export default Usage;