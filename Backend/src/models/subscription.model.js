import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },

    plan: {
      type: String,
      enum: ["free", "pro_monthly", "pro_yearly"],
      default: "free",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "active",
        "expired",
        "cancelled",
        "past_due",
        "trialing",
      ],
      default: "active",
      index: true,
    },

    gateway: {
      type: String,
      enum: ["none", "razorpay", "dodo"],
      default: "none",
    },

    currency: {
      type: String,
      enum: ["INR", "USD"],
      default: "INR",
    },

    billingCycle: {
      type: String,
      enum: ["monthly", "yearly", "free"],
      default: "free",
    },

    currentPeriodStart: {
      type: Date,
      default: Date.now,
    },

    currentPeriodEnd: {
      type: Date,
      default: null,
    },

    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },

    autoRenew: {
      type: Boolean,
      default: true,
    },

    monthlyMinutesRemaining: {
      type: Number,
      default: 0,
      min: 0,
    },

    paygMinutesRemaining: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastPaymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({
  user: 1,
  status: 1,
});

const Subscription = mongoose.model(
  "Subscription",
  subscriptionSchema
);

export default Subscription;