// File: middleware/validateId.middleware.js

import mongoose from "mongoose";
import { ApiError } from "../utils/ApiError.js";

export const validateMongoId = (paramName = "id") => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, `Invalid ID format for parameter: ${paramName}`));
    }
    next();
  };
};