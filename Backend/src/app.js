// File: backend/src/app.js

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";

// Routes & Middlewares
import authRouter from "./routes/auth.routes.js";
import transcriptRouter from "./routes/transcript.routes.js";
import errorHandler from "./middleware/error.middleware.js";
import { globalApiLimiter } from "./middleware/rateLimit.middleware.js";

const app = express();

// =========================================================================
// 1. ENTERPRISE SECURITY & HEADERS
// =========================================================================
app.use(helmet()); // 14+ secure HTTP headers (XSS, Clickjacking, MIME protection)

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true, // HTTP-Only cookies support
  })
);

// Payload size defense: 1MB se bade fake JSON ko block karega
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Global DDoS Rate Limiter on all /api routes
app.use("/api", globalApiLimiter);

// Health check endpoint (AWS / Uptime monitors ke liye)
app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy", timestamp: new Date() });
});

// =========================================================================
// 2. API ROUTES
// =========================================================================
app.use("/api/auth", authRouter);
app.use("/api/transcript", transcriptRouter);

// =========================================================================
// 3. GLOBAL ERROR HANDLER (Hamesha aakhiri middleware hona chahiye)
// =========================================================================
app.use(errorHandler);

export default app;