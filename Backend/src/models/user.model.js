// File: backend/src/models/user.model.js

import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [3, "Full name must be at least 3 characters"],
      maxlength: [50, "Full name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      required: function () {
        return this.provider === "LOCAL";
      },
      minlength: [8, "Password must be at least 8 characters"],
    },

    provider: {
      type: String,
      enum: ["LOCAL", "GOOGLE", "MICROSOFT", "GITHUB"],
      default: "LOCAL",
      required: true,
      index: true,
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },

    avatar: {
      type: String,
      default: null,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
  subscription: {
  plan: {
    type: String,
    default: "free",
  },

  status: {
    type: String,
    default: "active",
  },

  billingCycle: {
    type: String,
    enum: ["monthly", "yearly", "one_time"],
    default: "monthly",
  },

  provider: {
    type: String,
    default: null,
  },

  startedAt: Date,

  renewalDate: Date,

  lastRenewalAt: Date,
},

credits: {
  totalMinutes: {
    type: Number,
    default: 10,
  },

  usedMinutes: {
    type: Number,
    default: 0,
  },

  remainingMinutes: {
    type: Number,
    default: 10,
  },
},
  },
  {
    timestamps: true,
  },
);

userSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.__v;
  return userObject;
};

const User = mongoose.model("User", userSchema);

export default User;
