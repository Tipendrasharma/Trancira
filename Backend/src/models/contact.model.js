// File: backend/src/models/contact.model.js

import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    ip: { type: String },
    userAgent: { type: String, maxlength: 300 },
    status: { type: String, enum: ["new", "replied", "closed"], default: "new" },
    emailSent: { type: Boolean, default: false }, // support inbox tak email gayi ya nahi
  },
  { timestamps: true }
);

contactMessageSchema.index({ createdAt: -1 });

export default mongoose.models.ContactMessage ||
  mongoose.model("ContactMessage", contactMessageSchema);