// File: backend/src/controllers/auth.controllers.js

import {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessTokenService,
  getMeService,
  googleAuthService,
  verifyOtpService, // <-- Naya OTP Verify Service
  resendOtpService, // <-- Naya Resend OTP Service
} from "../services/auth.services.js";

import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { setAuthCookies } from "../config/cookie.config.js";
import User from "../models/user.model.js";

// =========================================================================
// 1. REGISTER (Ab cookies set nahi karega, OTP bhejkar email return karega)
// =========================================================================
async function register(req, res, next) {
  try {
    const result = await registerUser(req.body);

    if (!result.success) {
      return res.status(400).json(result);
    }

    // Notice: Yahan se cookie hata di gayi hai kyunki pehle OTP verify hoga!
    return res.status(200).json({
      success: true,
      message: result.message || "Verification code sent to your email.",
      email: result.email,
    });
  } catch (error) {
    next(error);
  }
}

// =========================================================================
// 2. VERIFY OTP (OTP check karega aur session cookies set karega)
// =========================================================================
async function verifyOtp(req, res, next) {
  try {
    const { email, otp } = req.body || {};

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and 6-digit OTP are required.",
      });
    }

    const result = await verifyOtpService({ email, otp });

    if (!result.success) {
      return res.status(400).json(result);
    }

    // OTP verify hone par hi secure HTTP-only cookies attach hongi
    setAuthCookies(res, result.tokens);

    return res.status(200).json({
      success: true,
      message: result.message || "Email verified successfully.",
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

// =========================================================================
// 3. RESEND OTP (Cooldown check karke naya OTP bhejega)
// =========================================================================
async function resendOtp(req, res, next) {
  try {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required to resend verification code.",
      });
    }

    const result = await resendOtpService(email);

    return res.status(200).json({
      success: true,
      message: result.message || "A new verification code has been dispatched.",
    });
  } catch (error) {
    next(error);
  }
}

// =========================================================================
// 4. LOGIN (Aapka exact existing login)
// =========================================================================
async function login(req, res, next) {
  try {
    const result = await loginUser(req.body);

    if (!result.success) {
      return res.status(400).json(result);
    }

    setAuthCookies(
      res,
      result.tokens || {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
    );

    return res.status(200).json({
      success: result.success,
      message: result.message,
      user: result.user,
    });
  } catch (error) {
    next(error);
  }
}

// =========================================================================
// 5. LOGOUT (Aapka exact existing logout)
// =========================================================================
async function logout(req, res, next) {
  try {
    const result = await logoutUser(req.user.id);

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
  } catch (error) {
    next(error);
  }
}

// =========================================================================
// 6. REFRESH TOKEN (Aapka safe 401 guard wala refresh)
// =========================================================================
async function refreshAccessToken(req, res, next) {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "No refresh token found. Please log in.",
      });
    }

    const result = await refreshAccessTokenService(refreshToken);

    const isProduction = process.env.NODE_ENV === "production";
    const cookieOptions = {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 15 * 60 * 1000,
      path: "/",
    };

    res.cookie("accessToken", result.accessToken, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Access token refreshed",
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: error.message || "Invalid or expired refresh token",
    });
  }
}

// =========================================================================
// 7. GET ME (Aapka exact existing getMe)
// =========================================================================
// File: backend/src/controllers/auth.controllers.js

export const getMe = asyncHandler(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  let user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // AUTO-HEAL: Agar purane user ke paas credits nahi hain, to default Free quota set karein
  if (!user.credits || user.credits.remainingMinutes === undefined || user.credits.totalMinutes === 0) {
    user.credits = {
      totalMinutes: 10,     // 10 min free Groq Turbo
      usedMinutes: 0,
      remainingMinutes: 10, // 10 min available
    };
    if (!user.subscription || !user.subscription.plan) {
      user.subscription = {
        plan: "free",
        status: "active",
      };
    }
    await user.save();
    console.log(user.subscription);
console.log(user.credits);
  }

  return res.status(200).json({
    success: true,
    user,
  });
});

// =========================================================================
// 8. GOOGLE AUTH (Aapka exact working googleAuth)
// =========================================================================
const googleAuth = asyncHandler(async (req, res) => {
  const { credential, code } = req.body || {};

  if (!credential && !code) {
    throw new ApiError(
      400,
      "Google credential token or authorization code is required.",
    );
  }

  const { user, tokens } = await googleAuthService({ credential, code });

  setAuthCookies(res, tokens);

  return res.status(200).json({
    success: true,
    message: "Google authentication successful.",
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      avatar: user.avatar,
      provider: user.provider,
      createdAt: user.createdAt,
    },
  });
});

export default {
  register,
  verifyOtp, // <-- Exported
  resendOtp, // <-- Exported
  login,
  logout,
  refreshAccessToken,
  getMe,
  googleAuth,
};
