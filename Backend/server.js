import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import { startRenewalJob } from "./src/jobs/renewal.job.js";

const PORT = process.env.PORT || 5000;

await connectDB();

startRenewalJob();

const server = http.createServer(app);

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

const shutdown = async (signal) => {
    console.log(`${signal} received`);

    server.close(async () => {
        console.log("HTTP Server Closed");

        await mongoose.connection.close();

        console.log("MongoDB Closed");

        process.exit(0);
    });

    setTimeout(() => {
        console.error("Force Shutdown");
        process.exit(1);
    }, 10000);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (err) => {
    console.error(err);
});

process.on("uncaughtException", (err) => {
    console.error(err);
    process.exit(1);
});