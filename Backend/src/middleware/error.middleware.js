// File: backend/middleware/error.middleware.js

import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

export const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    // 1. Multer Specific Errors (File too large etc.)
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        error = new ApiError(413, "File too large. Maximum allowed file size is 500MB.");
      } else {
        error = new ApiError(400, `Upload error: ${err.message}`);
      }
    }
    // 2. Mongoose Invalid ObjectId Error (CastError)
    else if (err.name === "CastError") {
      error = new ApiError(400, `Resource not found with invalid ${err.path}: ${err.value}`);
    }
    // 3. Mongoose Duplicate Field Error
    else if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || "field";
      error = new ApiError(409, `An account with this ${field} already exists.`);
    }
    // 4. JWT Token Errors
    else if (err.name === "JsonWebTokenError") {
      error = new ApiError(401, "Invalid authorization token.");
    } else if (err.name === "TokenExpiredError") {
      error = new ApiError(401, "Authorization token has expired. Please refresh session.");
    } 
    // 5. Default Internal Server Error
    else {
      const statusCode = err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      error = new ApiError(statusCode, message, err.errors || [], err.stack);
    }
  }

  const response = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors || [],
    ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
  };

  return res.status(error.statusCode).json(response);
};

export default errorHandler;