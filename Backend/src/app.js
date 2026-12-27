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
import paymentRouter from "./routes/payment.routes.js";
import { rawBodySaver } from "./middleware/rawBody.middleware.js";
import dashboardRouter from "./routes/dashboard.routes.js";

const app = express();
app.set("trust proxy", 1);

// =========================================================================
// 1. ENTERPRISE SECURITY & HEADERS
// =========================================================================
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }, // 👈 Google OAuth popup ko allow karega
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true, // HTTP-Only cookies support
  })
);

// Payload size defense: 1MB se bade fake JSON ko block karega
app.use(
    express.json({
        limit: "1mb",
        verify: rawBodySaver,
    })
);
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Global DDoS Rate Limiter on all /api routes
app.use("/api", globalApiLimiter);

// Health check endpoint (AWS / Uptime monitors ke liye)
// File: backend/src/app.js (Line 40 ke aas-paas)

// Health check endpoint (Dono /health aur /api/health ko support karega)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// =========================================================================
// 2. API ROUTES
// =========================================================================
app.use("/api/auth", authRouter);
app.use("/api/transcript", transcriptRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/dashboard", dashboardRouter);

// =========================================================================
// 3. GLOBAL ERROR HANDLER (Hamesha aakhiri middleware hona chahiye)
// =========================================================================
app.use(errorHandler);

export default app;