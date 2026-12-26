
import { OAuth2Client } from "google-auth-library";
import { ApiError } from "../utils/ApiError.js";

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET
);

export const verifyGoogleTokenOrCode = async ({ credential, code }) => {
  let idToken = credential;

  // Agar client ne authorization code bheja hai to use token me exchange karein
  if (code) {
    try {
      const { tokens } = await client.getToken({
        code,
        redirect_uri: "postmessage",
      });
      idToken = tokens.id_token;
    } catch (err) {
      throw new ApiError(401, `Failed to exchange Google auth code: ${err.message}`);
    }
  }

  if (!idToken) {
    throw new ApiError(400, "Google ID token or authorization code is required.");
  }

  // Google ke public certs ke against cryptographic verification
  let ticket;
  try {
    ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.VITE_GOOGLE_CLIENT_ID,
    });
  } catch (err) {
    throw new ApiError(401, `Google identity verification failed: ${err.message}`);
  }

  const payload = ticket.getPayload();

  // Security Guard: Check Issuer
  const validIssuers = ["accounts.google.com", "https://accounts.google.com"];
  if (!validIssuers.includes(payload.iss)) {
    throw new ApiError(401, "Invalid Google token issuer.");
  }

  // Security Guard: Reject Unverified Emails
  if (!payload.email_verified) {
    throw new ApiError(403, "Your Google email address is unverified. Please verify your Google account.");
  }

  return {
    sub: payload.sub, // Permanent unique ID from Google
    email: payload.email.toLowerCase(),
    fullName: payload.name || `${payload.given_name || ""} ${payload.family_name || ""}`.trim() || "Google User",
    avatar: payload.picture || null,
    emailVerified: payload.email_verified,
  };
};