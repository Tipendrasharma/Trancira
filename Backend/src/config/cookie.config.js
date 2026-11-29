// File: backend/config/cookies.config.js

const isProduction = process.env.NODE_ENV === "production";

// Base Security Options for Cookies
 const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,                                      // JavaScript cannot access (XSS immune)
  secure: isProduction,                                // HTTPS only in production
  sameSite: isProduction ? "none" : "lax",             // Cross-site cookie support in prod
  path: "/",
  maxAge: maxAgeMs,
});

// Single Reusable Function to Set Access + Refresh Cookies
export const setAuthCookies = (res, { accessToken, refreshToken }) => {
  // 15 mins Access Token cookie
  res.cookie("accessToken", accessToken, getCookieOptions(15 * 60 * 1000));

  // 7 days Refresh Token cookie
  res.cookie("refreshToken", refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000));
};

// Single Reusable Function to Clear Cookies on Logout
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

export { getCookieOptions};