// File: backend/src/controllers/auth.controllers.js

import {
  registerUser,
  verifyOtpService,
  resendOtpService,
  loginUser,
  logoutUser,
  refreshAccessTokenService,
  getMeService,
  googleAuthService,
} from "../services/auth.services.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { setAuthCookies } from "../config/cookie.config.js";

// =========================================================================
// 1. REGISTER (cookies set nahi hoti, OTP bhejkar email return karta hai)
// =========================================================================
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body || {};

  if (!fullName?.trim() || !email?.trim() || !password) {
    throw new ApiError(400, "Full name, email and password are required.");
  }
  if (password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters long.");
  }

  const result = await registerUser({ fullName, email, password });

  if (!result.success) {
    return res.status(400).json(result);
  }

  return res.status(200).json({
    success: true,
    message: result.message || "Verification code sent to your email.",
    email: result.email,
  });
});

// =========================================================================
// 2. VERIFY OTP (OTP check -> session cookies set)
// =========================================================================
export const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body || {};

  if (!email || !otp) {
    throw new ApiError(400, "Email and 6-digit OTP are required.");
  }

  const result = await verifyOtpService({ email, otp });

  if (!result.success) {
    return res.status(400).json(result);
  }

  setAuthCookies(res, result.tokens);

  return res.status(200).json({
    success: true,
    message: result.message || "Email verified successfully.",
    user: result.user,
  });
});

// =========================================================================
// 3. RESEND OTP
// =========================================================================
export const resendOtp = asyncHandler(async (req, res) => {
  const { email } = req.body || {};

  if (!email) {
    throw new ApiError(400, "Email is required to resend verification code.");
  }

  const result = await resendOtpService(email);

  // Pehle yahan hamesha 200 jaa raha tha, failure par bhi. Ab sahi status.
  if (!result.success) {
    return res.status(400).json(result);
  }

  return res.status(200).json({
    success: true,
    message: result.message || "A new verification code has been dispatched.",
  });
});

// =========================================================================
// 4. LOGIN
// =========================================================================
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required.");
  }

  const { user, tokens } = await loginUser({ email, password });

  // accessToken + refreshToken dono cookies
  setAuthCookies(res, tokens);

  return res.status(200).json({
    success: true,
    message: "Logged in successfully",
    user,
  });
});

// =========================================================================
// 5. LOGOUT
// =========================================================================
export const logout = asyncHandler(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const result = await logoutUser(userId);

  const isProduction = process.env.NODE_ENV === "production";
  const clearOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };

  res.clearCookie("accessToken", clearOptions);
  res.clearCookie("refreshToken", clearOptions);

  return res.status(200).json({
    success: result.success,
    message: result.message,
  });
});

// =========================================================================
// 6. REFRESH TOKEN
// =========================================================================
export const refreshAccessToken = asyncHandler(async (req, res) => {
  const { user, tokens } = await refreshAccessTokenService(req.cookies?.refreshToken);

  setAuthCookies(res, tokens);

  return res.status(200).json({
    success: true,
    message: "Access token refreshed successfully",
    user,
  });
});

// =========================================================================
// 7. GET ME
// =========================================================================
export const getMe = asyncHandler(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const user = await getMeService(userId);

  return res.status(200).json({
    success: true,
    user,
  });
});

// =========================================================================
// 8. GOOGLE AUTH
// =========================================================================
export const googleAuth = asyncHandler(async (req, res) => {
  const { credential, code } = req.body || {};

  if (!credential && !code) {
    throw new ApiError(400, "Google credential token or authorization code is required.");
  }

  const { user, tokens } = await googleAuthService({ credential, code });

  setAuthCookies(res, tokens);

  return res.status(200).json({
    success: true,
    message: "Google authentication successful.",
    user,
  });
});

export default {
  register,
  verifyOtp,
  resendOtp,
  login,
  logout,
  refreshAccessToken,
  getMe,
  googleAuth,
};