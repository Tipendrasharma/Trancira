// File: backend/src/services/auth.services.js

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import User from "../models/user.model.js";
import { generateAuthTokens } from "../utils/token.utils.js";
import { verifyGoogleTokenOrCode } from "./google.service.js";
import { emailService } from "./email.service.js";
import { ApiError } from "../utils/ApiError.js";

// =========================================================================
// Constants & helpers
// =========================================================================
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 Minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 Seconds
const MAX_ATTEMPTS = 5; // Max 5 attempts before invalidation

const DEFAULT_CREDITS = { totalMinutes: 30, usedMinutes: 0, remainingMinutes: 30 };

// Universal secret fallback (token.utils.js ke saath match hona chahiye)
const getRefreshSecret = () =>
  process.env.REFRESH_TOKEN_SECRET ||
  process.env.REFRESH_SECRET ||
  "refresh_secret_key_12345";

// Credits / subscription missing ho to default set karo. true return = user change hua (save karna hai)
function ensureCredits(user) {
  let changed = false;

  if (!user.credits || user.credits.remainingMinutes === undefined) {
    user.credits = { ...DEFAULT_CREDITS };
    changed = true;
  }
  if (!user.subscription || !user.subscription.plan) {
    user.subscription = { plan: "free", status: "active" };
    changed = true;
  }
  return changed;
}

// Client ko kabhi password / refreshToken / OTP fields mat bhejo
function sanitizeUser(user) {
  const obj = typeof user.toObject === "function" ? user.toObject() : { ...user };

  delete obj.password;
  delete obj.refreshToken;
  delete obj.verificationOtp;
  delete obj.verificationOtpExpires;
  delete obj.verificationOtpAttempts;
  delete obj.lastOtpSentAt;
  delete obj.__v;

  obj.id = String(obj._id);
  return obj;
}

const remainingCooldownSeconds = (lastOtpSentAt) => {
  if (!lastOtpSentAt) return 0;
  const elapsed = Date.now() - new Date(lastOtpSentAt).getTime();
  return elapsed < RESEND_COOLDOWN_MS ? Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000) : 0;
};

// =========================================================================
// 1. REGISTER (OTP Generation & Email Dispatch via Resend)
// =========================================================================
async function registerUser({ fullName, email, password }) {
  const cleanEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: cleanEmail });

  // Pehle se registered aur verified
  if (existingUser && existingUser.emailVerified) {
    return { success: false, message: "Email already registered. Please log in." };
  }

  let user;

  if (existingUser && !existingUser.emailVerified) {
    // Rule 4: 60s cooldown
    const wait = remainingCooldownSeconds(existingUser.lastOtpSentAt);
    if (wait > 0) {
      return { success: false, message: `Please wait ${wait}s before requesting a new code.` };
    }
  }

  const otp = emailService.generateOtp();
  const hashedPassword = await bcrypt.hash(password, 10);
  const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

  if (existingUser && !existingUser.emailVerified) {
    // Rule 6: naya OTP aate hi purana OTP aur attempts reset
    existingUser.fullName = fullName.trim();
    existingUser.password = hashedPassword;
    existingUser.verificationOtp = otp;
    existingUser.verificationOtpExpires = otpExpires;
    existingUser.verificationOtpAttempts = 0;
    existingUser.lastOtpSentAt = new Date();
    await existingUser.save();
    user = existingUser;
  } else {
    user = await User.create({
      fullName: fullName.trim(),
      email: cleanEmail,
      password: hashedPassword,
      provider: "LOCAL",
      emailVerified: false,
      verificationOtp: otp,
      verificationOtpExpires: otpExpires,
      verificationOtpAttempts: 0,
      lastOtpSentAt: new Date(),
    });
  }

  await emailService.sendVerificationOtp({
    toEmail: cleanEmail,
    fullName: user.fullName,
    otp,
  });

  return {
    success: true,
    message: "Verification code sent to your email.",
    email: cleanEmail,
  };
}

// =========================================================================
// 2. VERIFY OTP (Marks verified & issues tokens)
// =========================================================================
async function verifyOtpService({ email, otp }) {
  const cleanEmail = email.toLowerCase().trim();
  const cleanOtp = String(otp).trim();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    return { success: false, message: "User not found. Please register first." };
  }

  if (user.emailVerified) {
    return { success: false, message: "Email is already verified. Please log in." };
  }

  if (!user.verificationOtp) {
    return { success: false, message: "No active verification code found. Please request a new one." };
  }

  // Rule 2: Expiry (10 mins)
  if (new Date() > new Date(user.verificationOtpExpires)) {
    user.verificationOtp = null;
    user.verificationOtpExpires = null;
    await user.save();
    return { success: false, message: "Verification code has expired. Please request a new one." };
  }

  // Rule 3: Max attempts
  if (user.verificationOtpAttempts >= MAX_ATTEMPTS) {
    user.verificationOtp = null;
    user.verificationOtpExpires = null;
    user.verificationOtpAttempts = 0;
    await user.save();
    return {
      success: false,
      message: "Maximum verification attempts exceeded. Code invalidated for security. Please request a new code.",
    };
  }

  // Code match
  if (user.verificationOtp !== cleanOtp) {
    user.verificationOtpAttempts += 1;
    await user.save();
    const remaining = MAX_ATTEMPTS - user.verificationOtpAttempts;
    return { success: false, message: `Incorrect code. ${remaining} attempt(s) remaining.` };
  }

  // Rule 5: verify ke baad OTP turant invalidate
  user.emailVerified = true;
  user.verificationOtp = null;
  user.verificationOtpExpires = null;
  user.verificationOtpAttempts = 0;
  user.lastLoginAt = new Date();
  ensureCredits(user);

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return {
    success: true,
    message: "Email verified successfully.",
    user: sanitizeUser(user),
    tokens,
  };
}

// =========================================================================
// 3. RESEND OTP (Rule 4: 60s Cooldown & invalidate old)
// =========================================================================
async function resendOtpService(email) {
  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    return { success: false, message: "No account found with this email." };
  }

  if (user.emailVerified) {
    return { success: false, message: "Email is already verified. Please log in." };
  }

  const wait = remainingCooldownSeconds(user.lastOtpSentAt);
  if (wait > 0) {
    return { success: false, message: `Please wait ${wait}s before requesting a new code.` };
  }

  const newOtp = emailService.generateOtp();
  user.verificationOtp = newOtp;
  user.verificationOtpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  user.verificationOtpAttempts = 0;
  user.lastOtpSentAt = new Date();
  await user.save();

  await emailService.sendVerificationOtp({
    toEmail: user.email,
    fullName: user.fullName,
    otp: newOtp,
  });

  return { success: true, message: "A new verification code has been sent to your email." };
}

// =========================================================================
// 4. LOGIN (unverified users blocked; throws ApiError on failure)
// =========================================================================
async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase().trim() });

  // Google-only account (password nahi) ya user nahi mila -> same generic message
  if (!user || !user.password) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid email or password.");
  }

  // Password sahi hone ke BAAD verification check (account enumeration se bachne ke liye)
  if (!user.emailVerified) {
    throw new ApiError(403, "Please verify your email before logging in. Check your inbox.");
  }

  ensureCredits(user);

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  user.lastLoginAt = new Date();
  await user.save();

  return {
    user: sanitizeUser(user),
    tokens,
  };
}

// =========================================================================
// 5. LOGOUT
// =========================================================================
async function logoutUser(userId) {
  const user = await User.findById(userId);

  if (!user) {
    return { success: false, message: "User not found" };
  }

  user.refreshToken = "";
  await user.save();

  return { success: true, message: "Logout successful" };
}

// =========================================================================
// 6. REFRESH TOKEN (verify -> DB match -> rotate -> new pair)
// =========================================================================
async function refreshAccessTokenService(incomingRefreshToken) {
  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token missing. Please log in.");
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, getRefreshSecret());
  } catch (err) {
    throw new ApiError(401, "Refresh token expired or invalid. Please log in again.");
  }

  const user = await User.findById(decoded.id || decoded._id);
  if (!user) {
    throw new ApiError(401, "User session expired or user no longer exists.");
  }

  if (!user.refreshToken || user.refreshToken !== incomingRefreshToken) {
    throw new ApiError(401, "Session is no longer valid. Please log in again.");
  }

  // Rotation: naya pair banao aur DB me naya refresh token save karo
  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return {
    user: sanitizeUser(user),
    tokens,
  };
}

// =========================================================================
// 7. GET ME
// =========================================================================
async function getMeService(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (ensureCredits(user)) {
    await user.save();
  }

  return sanitizeUser(user);
}

// =========================================================================
// 8. GOOGLE AUTH
// =========================================================================
async function googleAuthService({ credential, code }) {
  const googleProfile = await verifyGoogleTokenOrCode({ credential, code });

  let user = await User.findOne({ googleId: googleProfile.sub });

  if (user) {
    user.lastLoginAt = new Date();
  } else {
    user = await User.findOne({ email: googleProfile.email });

    if (user) {
      user.googleId = googleProfile.sub;
      user.emailVerified = true;
      user.lastLoginAt = new Date();
      if (!user.avatar && googleProfile.avatar) {
        user.avatar = googleProfile.avatar;
      }
    } else {
      user = new User({
        fullName: googleProfile.fullName,
        email: googleProfile.email,
        googleId: googleProfile.sub,
        provider: "GOOGLE",
        avatar: googleProfile.avatar,
        emailVerified: true,
        lastLoginAt: new Date(),
      });
    }
  }

  if (!user) {
    throw new ApiError(500, "Unable to complete Google authentication.");
  }

  ensureCredits(user);

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return { user, tokens };
}

export {
  registerUser,
  verifyOtpService,
  resendOtpService,
  loginUser,
  logoutUser,
  refreshAccessTokenService,
  getMeService,
  googleAuthService,
};