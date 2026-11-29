// File: backend/utils/token.utils.js

import jwt from "jsonwebtoken";

// Access Token: 15 minutes lifetime
export const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      provider: user.provider || "LOCAL",
    },
    process.env.ACCESS_TOKEN_SECRET || "access_secret_key_12345",
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "15m" }
  );
};

// Refresh Token: 7 days lifetime
export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id || user.id,
    },
    process.env.REFRESH_TOKEN_SECRET || "refresh_secret_key_12345",
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "7d" }
  );
};

// Unified Token Generator (Reused across Login, Register & Google Auth)
export const generateAuthTokens = (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  return { accessToken, refreshToken };
};