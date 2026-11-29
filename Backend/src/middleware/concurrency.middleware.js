// File: backend/middleware/concurrency.middleware.js

import { ApiError } from "../utils/ApiError.js";

// In-Memory active job tracking (Zero external dependency / ₹0 Cost)
const activeJobsPerUser = new Map();
const MAX_CONCURRENT_JOBS = 2; // Per-user limit

export const limitUserConcurrency = (req, res, next) => {
  const userId = req.user?.id || req.user?._id;

  if (!userId) {
    return next();
  }

  const userKey = userId.toString();
  const currentActiveJobs = activeJobsPerUser.get(userKey) || 0;

  // Agar user already 2 jobs process kar raha hai to reject karein
  if (currentActiveJobs >= MAX_CONCURRENT_JOBS) {
    return next(
      new ApiError(
        429,
        "You already have 2 active transcriptions processing. Please wait for one to finish before starting another."
      )
    );
  }

  // Active job count increment karein
  activeJobsPerUser.set(userKey, currentActiveJobs + 1);

  // Request complete hone par (chahe success ho ya error) lock release karein
  const releaseLock = () => {
    const count = activeJobsPerUser.get(userKey) || 1;
    if (count <= 1) {
      activeJobsPerUser.delete(userKey);
    } else {
      activeJobsPerUser.set(userKey, count - 1);
    }
  };

  res.on("finish", releaseLock);
  res.on("close", releaseLock);

  next();
};