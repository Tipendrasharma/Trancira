// File: backend/routes/transcript.routes.js

import express from "express";
import { upload, handleUploadCleanup } from "../middleware/upload.middleware.js";
import transcriptController from "../controllers/transcript.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validateMongoId } from "../middleware/validateId.middleware.js";
import { limitUserConcurrency } from "../middleware/concurrency.middleware.js";

const router = express.Router();

// 1. Generation Endpoint protected with: Authentication + Concurrency Guard + Upload Cleanup + Multer
router.post(
  "/",
  authenticate,
  limitUserConcurrency,
  handleUploadCleanup,
  upload.single("media"),
  transcriptController.generateTranscript
);

// 2. History & Search
router.get("/", authenticate, transcriptController.getTranscriptHistory);
router.get("/search", authenticate, transcriptController.searchTranscript);

// 3. Details, Deletion & Download Protected with validateMongoId
router.get("/:id", authenticate, validateMongoId("id"), transcriptController.getTranscriptById);
router.delete("/:id", authenticate, validateMongoId("id"), transcriptController.deleteTranscript);
router.get(
  "/:id/download/:format",
  authenticate,
  validateMongoId("id"),
  transcriptController.downloadTranscript
);
router.get("/public/:id", validateMongoId("id"), transcriptController.getPublicTranscriptById);

export default router;