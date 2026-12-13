// File: backend/src/utils/geo.utils.js

export function detectUserCountry(req) {
  // 1. Cloudflare CDN Header (Most reliable in production)
  const cfCountry = req.headers['cf-ipcountry'];
  if (cfCountry && cfCountry !== 'XX') {
    return cfCountry.toUpperCase();
  }

  // 2. Vercel / AWS / Reverse Proxy Country Headers
  const vercelCountry = req.headers['x-vercel-ip-country'];
  if (vercelCountry) {
    return vercelCountry.toUpperCase();
  }

  const cloudfrontCountry = req.headers['cloudfront-viewer-country'];
  if (cloudfrontCountry) {
    return cloudfrontCountry.toUpperCase();
  }

  // 3. Developer override for local testing (e.g. http://localhost:5000/api/payment/pricing?country=US)
  if (process.env.NODE_ENV !== 'production' && req.query.country) {
    return req.query.country.toUpperCase();
  }

  // 4. Default Fallback
  // Local development (localhost ::1 / 127.0.0.1) defaults to 'IN' (India)
  return 'IN';
}