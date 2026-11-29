// File: backend/src/services/auth.services.js

import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { 
  generateAccessToken, 
  generateRefreshToken, 
  generateAuthTokens 
} from "../utils/token.utils.js";
import { verifyGoogleTokenOrCode } from "../services/google.service.js";
import { emailService } from "./email.service.js";
import { ApiError } from "../utils/ApiError.js";

const OTP_EXPIRY_MS = 10 * 60 * 1000;   // 10 Minutes
const RESEND_COOLDOWN_MS = 60 * 1000;   // 60 Seconds
const MAX_ATTEMPTS = 5;                 // Max 5 attempts before invalidation

// =========================================================================
// 1. REGISTER (OTP Generation & Email Dispatch via Resend)
// =========================================================================
async function registerUser(userData) {
  const { fullName, email, password } = userData;
  const cleanEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: cleanEmail });

  // Agar user pehle se registered hai aur verified bhi hai
  if (existingUser && existingUser.emailVerified) {
    return {
      success: false,
      message: "Email already registered. Please log in.",
    };
  }

  // 6-digit cryptographic OTP
  const otp = emailService.generateOtp();
  const hashpassword = await bcrypt.hash(password, 10);
  const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

  let user;

  if (existingUser && !existingUser.emailVerified) {
    // Cooldown check (Rule 4: 60s delay)
    if (existingUser.lastOtpSentAt && Date.now() - new Date(existingUser.lastOtpSentAt).getTime() < RESEND_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(existingUser.lastOtpSentAt).getTime())) / 1000);
      return {
        success: false,
        message: `Please wait ${remainingSeconds}s before requesting a new code.`,
      };
    }

    // Rule 6: Naya OTP aate hi purana OTP aur attempts reset
    existingUser.fullName = fullName.trim();
    existingUser.password = hashpassword;
    existingUser.verificationOtp = otp;
    existingUser.verificationOtpExpires = otpExpires;
    existingUser.verificationOtpAttempts = 0;
    existingUser.lastOtpSentAt = new Date();
    await existingUser.save();
    user = existingUser;
  } else {
    // Naya unverified user create karein
    user = await User.create({
      fullName: fullName.trim(),
      email: cleanEmail,
      password: hashpassword,
      provider: "LOCAL",
      emailVerified: false,
      verificationOtp: otp,
      verificationOtpExpires: otpExpires,
      verificationOtpAttempts: 0,
      lastOtpSentAt: new Date(),
    });
  }

  // Resend se real OTP email dispatch karein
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
// 2. VERIFY OTP (Enforces all 6 Rules, Marks Verified & Issues Tokens)
// =========================================================================
async function verifyOtpService({ email, otp }) {
  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    return {
      success: false,
      message: "User not found. Please register first.",
    };
  }

  if (user.emailVerified) {
    return {
      success: false,
      message: "Email is already verified. Please log in.",
    };
  }

  if (!user.verificationOtp) {
    return {
      success: false,
      message: "No active verification code found. Please request a new one.",
    };
  }

  // Rule 2: Expiry Check (10 mins)
  if (new Date() > new Date(user.verificationOtpExpires)) {
    user.verificationOtp = null;
    user.verificationOtpExpires = null;
    await user.save();
    return {
      success: false,
      message: "Verification code has expired. Please request a new one.",
    };
  }

  // Rule 3: Max Attempts Guard (Max 5 attempts to stop brute-forcing)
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

  // Check code match
  if (user.verificationOtp !== otp.trim()) {
    user.verificationOtpAttempts += 1;
    await user.save();
    const remaining = MAX_ATTEMPTS - user.verificationOtpAttempts;
    return {
      success: false,
      message: `Incorrect code. ${remaining} attempt(s) remaining.`,
    };
  }

  // Rule 5: Verify hone ke baad OTP immediately invalidate
  user.emailVerified = true;
  user.verificationOtp = null;
  user.verificationOtpExpires = null;
  user.verificationOtpAttempts = 0;
  user.lastLoginAt = new Date();

  // Tokens generation
  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  const safeUser = {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    avatar: user.avatar,
    emailVerified: true,
  };

  return {
    success: true,
    message: "Email verified successfully.",
    user: safeUser,
    tokens,
  };
}

// =========================================================================
// 3. RESEND OTP (Rule 4: 60s Cooldown & Invalidate Old)
// =========================================================================
async function resendOtpService(email) {
  const cleanEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    return {
      success: false,
      message: "No account found with this email.",
    };
  }

  if (user.emailVerified) {
    return {
      success: false,
      message: "Email is already verified. Please log in.",
    };
  }

  // Cooldown check (60s delay)
  if (user.lastOtpSentAt && Date.now() - new Date(user.lastOtpSentAt).getTime() < RESEND_COOLDOWN_MS) {
    const remaining = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(user.lastOtpSentAt).getTime())) / 1000);
    return {
      success: false,
      message: `Please wait ${remaining}s before requesting a new code.`,
    };
  }

  // Naya 6-digit OTP
  const newOtp = emailService.generateOtp();
  user.verificationOtp = newOtp;
  user.verificationOtpExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  user.verificationOtpAttempts = 0;
  user.lastOtpSentAt = new Date();
  await user.save();

  // Send via Resend
  await emailService.sendVerificationOtp({
    toEmail: user.email,
    fullName: user.fullName,
    otp: newOtp,
  });

  return {
    success: true,
    message: "A new verification code has been sent to your email.",
  };
}

// =========================================================================
// 4. LOGIN (Blocks Unverified Users)
// =========================================================================
async function loginUser(loginData) {
  const { email, password } = loginData;
  const cleanEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: cleanEmail });

  if (!user || !user.password) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }

  // Security Guard: Unverified email ko login se block karein
  if (!user.emailVerified) {
    return {
      success: false,
      message: "Please verify your email before logging in. Check your inbox.",
    };
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);

  if (!isPasswordCorrect) {
    return {
      success: false,
      message: "Invalid email or password",
    };
  }

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  user.lastLoginAt = new Date();
  await user.save();

  return {
    success: true,
    message: "User logged in successfully",
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      avatar: user.avatar,
    },
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    tokens,
  };
}

// =========================================================================
// 5. LOGOUT (Aapka exact existing logout)
// =========================================================================
async function logoutUser(userId) {
  const user = await User.findById(userId);

  if (!user) {
    return {
      success: false,
      message: "User not found",
    };
  }

  user.refreshToken = "";
  await user.save();

  return {
    success: true,
    message: "Logout successful",
  };
}

// =========================================================================
// 6. REFRESH TOKEN (Aapka exact existing refresh service)
// =========================================================================
async function refreshAccessTokenService(refreshToken) {
  if (!refreshToken) {
    throw new Error("Refresh token missing");
  }

  const decoded = jwt.verify(
    refreshToken,
    process.env.REFRESH_TOKEN_SECRET || process.env.REFRESH_SECRET || "refresh_secret_key_12345"
  );

  const user = await User.findById(decoded.id);

  if (!user) {
    throw new Error("User not found");
  }

  if (user.refreshToken !== refreshToken) {
    throw new Error("Invalid refresh token");
  }

  const accessToken = generateAccessToken(user);

  return {
    accessToken,
  };
}

// =========================================================================
// 7. GET ME (Aapka exact existing getMe service)
// =========================================================================
async function getMeService(userId) {
  const user = await User.findById(userId).select("-password -refreshToken");

  if (!user) {
    return {
      success: false,
      message: "User not found",
    };
  }

  return {
    success: true,
    user,
  };
}

// =========================================================================
// 8. GOOGLE AUTH (Aapka exact working googleAuth)
// =========================================================================
async function googleAuthService({ credential, code }) {
  const googleProfile = await verifyGoogleTokenOrCode({ credential, code });

  let user = await User.findOne({ googleId: googleProfile.sub });

  if (user) {
    user.lastLoginAt = new Date();
    await user.save();
  } else {
    user = await User.findOne({ email: googleProfile.email });

    if (user) {
      user.googleId = googleProfile.sub;
      user.emailVerified = true;
      user.lastLoginAt = new Date();
      if (!user.avatar && googleProfile.avatar) {
        user.avatar = googleProfile.avatar;
      }
      await user.save();
    } else {
      user = await User.create({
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

  const tokens = generateAuthTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  return { user, tokens };
}

export { 
  registerUser, 
  verifyOtpService,   // <-- Exported
  resendOtpService,   // <-- Exported
  loginUser, 
  logoutUser, 
  refreshAccessTokenService, 
  getMeService, 
  googleAuthService 
};