

import crypto from "crypto";

export const generateSecureOtp = () => {
  // Cryptographically secure 6-digit integer (100000 to 999999)
  return crypto.randomInt(100000, 1000000).toString();
};