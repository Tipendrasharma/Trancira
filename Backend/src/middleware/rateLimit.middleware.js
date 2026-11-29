// File: backend/middleware/rateLimit.middleware.js

import rateLimit from "express-rate-limit";
import { ApiError } from "../utils/ApiError.js";

// 1. Strict Auth Rate Limiter (Brute-Force Defense for Login / Register / Google)
// Max 10 attempts per 15 minutes per IP
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minutes
  max: 10,
  standardHeaders: true,    // Return standard rate limit info in headers
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(
      new ApiError(
        429,
        "Too many authentication attempts from this IP. Please try again after 15 minutes."
      )
    );
  },
});

// 2. General Global API Limiter (DDoS Defense)
// Max 250 requests per 15 minutes per IP
export const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 250,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(
      new ApiError(
        429,
        "Too many requests to Audio Intel API. Please slow down."
      )
    );
  },
});