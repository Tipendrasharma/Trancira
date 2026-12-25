// File: backend/src/controllers/contact.controllers.js

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { submitContactMessage } from "../services/contact.services.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, message, website } = req.body || {};

  // Honeypot: real users ko ye hidden field dikhti hi nahi, bots ise bhar dete hain.
  // Bot ko success dikhao par kuch save/send mat karo.
  if (website) {
    return res.status(200).json({ success: true, message: "Message sent.", reference: "000000" });
  }

  const cleanName = String(name ?? "").trim();
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  const cleanMessage = String(message ?? "").trim();

  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new ApiError(400, "Please enter your name (2 to 80 characters).");
  }
  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
    throw new ApiError(400, "Please enter a valid email address.");
  }
  if (cleanMessage.length < 10 || cleanMessage.length > 2000) {
    throw new ApiError(400, "Your message should be between 10 and 2000 characters.");
  }

  const { reference } = await submitContactMessage({
    name: cleanName,
    email: cleanEmail,
    message: cleanMessage,
    ip: req.ip,
    userAgent: req.get("user-agent")?.slice(0, 300),
  });

  return res.status(201).json({
    success: true,
    message: "Message sent.",
    reference,
  });
});