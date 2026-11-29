// File: backend/server.js

import "dotenv/config";
import mongoose from "mongoose";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";

const PORT = process.env.PORT || 5000;

// Database connect karein
await connectDB();

// HTTP Server start karein
const server = app.listen(PORT, () => {
  console.log(`🚀 Audio Intel Production Server running on port ${PORT}`);
});

// =========================================================================
// GRACEFUL SHUTDOWN (Zero-Drop Deployments & Clean Disconnect)
// =========================================================================
const handleGracefulShutdown = (signal) => {
  console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);

  // Nayi requests accept karna band karein, active requests ko finish hone dein
  server.close(async () => {
    console.log("🔒 Closed all incoming HTTP connections.");

    try {
      // MongoDB pool cleanly close karein
      await mongoose.connection.close(false);
      console.log("📦 MongoDB connection closed cleanly.");
      process.exit(0);
    } catch (err) {
      console.error("❌ Error closing MongoDB connection:", err);
      process.exit(1);
    }
  });

  // Agar 10s tak koi process hang ho jaye, to force exit karein
  setTimeout(() => {
    console.error("⚠️ Forcefully terminating server after 10s timeout.");
    process.exit(1);
  }, 10000);
};

// OS Signals Listeners (Deployments & Manual Stop)
process.on("SIGTERM", () => handleGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => handleGracefulShutdown("SIGINT"));

// Unexpected Process Crash Guards
process.on("unhandledRejection", (reason, promise) => {
  console.error("💥 Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("💥 Uncaught Exception:", err);
  process.exit(1);
});