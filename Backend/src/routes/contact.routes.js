// File: backend/src/routes/contact.routes.js
//
// app.js / server.js me mount karo:
//   import contactRoutes from "./routes/contact.routes.js";
//   app.use("/api/contact", contactRoutes);      // prefix wahi rakho jo baaki routes me hai
//
// Proxy ke peeche (Render, Railway, Nginx...) deploy ho to ye bhi zaroori hai, warna sabka IP ek dikhega:
//   app.set("trust proxy", 1);

import { Router } from "express";
import { submitContact } from "../controllers/contact.controllers.js";

const router = Router();

// Simple in-memory limiter: ek IP se 5 messages / ghanta.
// Multiple servers chalte hon to express-rate-limit + Redis store use karo.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [key, times] of hits) {
    const recent = times.filter((t) => now - t < WINDOW_MS);
    if (recent.length) hits.set(key, recent);
    else hits.delete(key);
  }
}, 10 * 60 * 1000).unref();

function contactRateLimit(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < WINDOW_MS);

  if (recent.length >= MAX_PER_WINDOW) {
    res.set("Retry-After", String(Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)));
    return res.status(429).json({
      success: false,
      message: "Too many messages. Please try again later.",
    });
  }

  recent.push(now);
  hits.set(req.ip, recent);
  next();
}

router.post("/", contactRateLimit, submitContact);

export default router;