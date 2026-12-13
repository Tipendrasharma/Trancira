// File: backend/src/models/payment.model.js

import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    provider: {
      type: String,
      enum: ["razorpay", "dodo"],
      required: true,
    },

    orderId: {
      type: String,
      required: true,
      unique: true, // Idempotency check: prevents duplicate processing
      index: true,
    },

    paymentId: {
      type: String,
      default: null, // Populated upon successful webhook verification
      index: true,
    },

    signature: {
      type: String,
      default: null,
    },

    country: {
      type: String,
      default: "IN",
    },

    plan: {
      type: String,
      enum: ["pro_monthly", "pro_yearly", "payg"],
      required: true,
    },

    billingCycle: {
      type: String,
      enum: ["monthly", "yearly", "one_time"],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    currency: {
      type: String,
      enum: ["INR", "USD"],
      required: true,
    },
    gatewayCustomerId: {
      type: String,
      default: null,
    },
    refundId: {
      type: String,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: null,
    },
    invoiceNumber: {
      type: String,
      default: null,
    },
    invoiceUrl: {
      type: String,
      default: null,
    },
    webhookProcessed: {
      type: Boolean,
      default: false,
    },
    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    status: {
      type: String,
      enum: [
        "created",
        "pending",
        "authorized",
        "captured",
        "failed",
        "cancelled",
        "refunded",
        "partially_refunded",
      ],
      default: "pending",
      index: true,
    },

    receipt: {
      type: String,
      default: null,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

// Compound Index: Fast billing history query for user
paymentSchema.index({ user: 1, createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
