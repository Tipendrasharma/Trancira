// File: backend/middleware/upload.middleware.js

import multer from "multer";
import fs from "fs";
import path from "path";
import { ApiError } from "../utils/ApiError.js";

// Ensure 'uploads' folder hamesha exist kare
const uploadDir = path.resolve("uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// 1. Storage Configuration with Safe Unique Filenames
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `media-${uniqueSuffix}${ext}`);
  },
});

// 2. Strict MIME Type Whitelist (Executables .exe, .sh, .php are completely blocked)
const allowedMimeTypes = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "video/mp4",
  "video/mpeg",
  "video/quicktime", // .mov
  "video/webm",
  "video/x-matroska", // .mkv
];

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `Unsupported media format (${file.mimetype}). Supported formats: MP3, WAV, M4A, MP4, MOV, WEBM.`
      ),
      false
    );
  }
};

// 3. Multer Engine with 500MB Hard Ceiling
export const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB Max
  },
  fileFilter,
});

// 4. Orphan File Cleanup: Agar client upload ke dauran disconnect ho jaye to temp file delete karein
export const handleUploadCleanup = (req, res, next) => {
  req.on("aborted", () => {
    if (req.file?.path) {
      fs.unlink(req.file.path, () => {});
    }
  });
  next();
};

export default upload;