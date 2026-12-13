// File: backend/src/middleware/creditGuard.middleware.js

import User from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';

export const requireActiveCredits = async (req, res, next) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);

    const remaining = user?.credits?.remainingMinutes || 0;

    if (remaining <= 0) {
      return next(
        new ApiError(
          402,
          'Your transcription minutes are exhausted. Please upgrade to Pro or purchase Pay As You Go hours.'
        )
      );
    }

    req.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
};