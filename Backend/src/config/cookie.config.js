// File: backend/src/config/cookies.config.js

const isProduction = process.env.NODE_ENV === "production"|| Boolean(process.env.RENDER);

// Unified Cookie Options Engine
export const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: isProduction,                     // Localhost par FALSE rahega taaki browser delete na kare
  sameSite: isProduction ? "none" : "lax",  // Localhost par "lax"
  path: "/",                                // Hamesha "/" hona zaroori hai
  maxAge: maxAgeMs,
});

// Sets Both Access (15m) and Refresh (7d) Cookies
export const setAuthCookies = (res, { accessToken, refreshToken }) => {
  // 1. Access token (15 mins)
  res.cookie("accessToken", accessToken, getCookieOptions(15 * 60 * 1000));

  // 2. Refresh token (7 full days)
  if (refreshToken) {
    res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));
  }
};

// Clears cookies on logout
export const clearAuthCookies = (res) => {
  const clearOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };

  res.clearCookie("accessToken", clearOptions);
  res.clearCookie("refreshToken", clearOptions);
};