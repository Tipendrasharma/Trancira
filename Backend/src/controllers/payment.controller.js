// File: backend/src/controllers/payment.controller.js

import crypto from "crypto";
import { detectUserCountry } from "../utils/geo.utils.js";
import { PRICING_CONFIG, PLANS, CURRENCIES } from "../config/pricing.js";
import { createOrderService } from "../services/payment.service.js";
import { allocateCreditsAndFulfill } from "../services/paymentCredit.service.js";
import Payment from "../models/payment.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import User from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";

// =============================================================================
// 1. PUBLIC PRICING API (Server-Side Auto Country Detection & Pricing)
// =============================================================================
export const getPublicPricing = asyncHandler(async (req, res) => {
  const countryCode = detectUserCountry(req);
  const isIndia = countryCode === "IN";

  const currency = isIndia ? CURRENCIES.INR : CURRENCIES.USD;
  const gateway = isIndia ? "razorpay" : "dodo";
  const symbol = isIndia ? "₹" : "$";

  const freeConfig = PRICING_CONFIG[PLANS.FREE];
  const monthlyConfig = PRICING_CONFIG[PLANS.PRO_MONTHLY];
  const yearlyConfig = PRICING_CONFIG[PLANS.PRO_YEARLY];
  const paygConfig = PRICING_CONFIG[PLANS.PAYG];

  return res.status(200).json({
    success: true,
    country: countryCode,
    isIndia,
    currency,
    gateway,
    symbol,
    plans: {
      free: {
        id: "free",
        name: freeConfig.name,
        amount: 0,
        formatted: `${symbol}0`,
        periodNote: "Free forever",
        features: freeConfig.features,
      },
      pro_monthly: {
        id: "pro_monthly",
        name: monthlyConfig.name,
        amount: monthlyConfig.prices[currency].amount,
        formatted: `${symbol}${monthlyConfig.prices[currency].amount}`,
        periodNote: isIndia ? "per month (via Razorpay)" : "per month (via Dodo Payments)",
        gateway,
        features: monthlyConfig.features,
      },
      pro_yearly: {
        id: "pro_yearly",
        name: yearlyConfig.name,
        amount: yearlyConfig.prices[currency].amount,
        formatted: `${symbol}${yearlyConfig.prices[currency].amount}`,
        monthlyEquivalent: `${symbol}${yearlyConfig.prices[currency].monthlyEquivalent}`,
        periodNote: isIndia ? "per year (≈ ₹79/month)" : "per year (≈ $6.25/month)",
        gateway,
        features: yearlyConfig.features,
      },
      payg: {
        id: "payg",
        name: paygConfig.name,
        ratePerHour: paygConfig.ratePerHour[currency].amount,
        formattedRate: `${symbol}${paygConfig.ratePerHour[currency].amount}/hour`,
        symbol,
        expiryMonths: paygConfig.expiryMonths,
        features: paygConfig.features,
      },
    },
  });
});

// =============================================================================
// 2. CREATE ORDER API (Initiate Razorpay / Dodo Checkout)
// =============================================================================
export const createOrder = asyncHandler(async (req, res) => {
  const { planId, hours } = req.body || {};
  const user = req.user;

  if (!planId) {
    throw new ApiError(400, "Plan ID is required to initiate checkout.");
  }

  const orderData = await createOrderService({
    planId,
    hours: hours ? Number(hours) : 1,
    user,
    req,
  });

  return res.status(200).json({
    success: true,
    message: "Payment order initialized successfully.",
    ...orderData,
  });
});

// =============================================================================
// 3. INSTANT CLIENT-SIDE RAZORPAY VERIFICATION (Standard JSON Response)
// =============================================================================
// File: backend/src/controllers/payment.controller.js
// verifyRazorpayPayment function ko replace karein:

export const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(400, "Missing payment verification parameters.");
  }

  // 1. Clean Secret from .env (Removes accidental spaces or quotes)
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim().replace(/['"]/g, '');

  if (!keySecret) {
    console.error("❌ FATAL: RAZORPAY_KEY_SECRET is missing in backend/.env!");
    throw new ApiError(500, "Server configuration error: Key Secret missing.");
  }

  // 2. Generate expected HMAC SHA256 Signature
  const bodyText = `${razorpay_order_id}|${razorpay_payment_id}`;
  const generatedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(bodyText)
    .digest("hex");

  console.log("🔍 [PAYMENT VERIFICATION DEBUG]");
  console.log("Order ID:", razorpay_order_id);
  console.log("Payment ID:", razorpay_payment_id);
  console.log("Expected (Generated):", generatedSignature);
  console.log("Received Signature:", razorpay_signature);
  console.log("Signatures Match?:", generatedSignature === razorpay_signature);

  // 3. Signature Comparison
  if (generatedSignature !== razorpay_signature) {
    console.error("❌ Signature mismatch! Check if RAZORPAY_KEY_SECRET matches your RAZORPAY_KEY_ID in .env");
    throw new ApiError(400, "Invalid payment signature. Verification failed.");
  }

  // 4. Fulfill Credits & Upgrade User to Pro
  const updatedUser = await allocateCreditsAndFulfill({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    provider: "razorpay",
    signature: razorpay_signature,
  });

  console.log("🎉 User upgraded to PRO successfully!");

  return res.status(200).json({
    success: true,
    message: "Payment verified. Pro subscription active!",
    user: updatedUser,
  });
});
// =============================================================================
// 4. BILLING & INVOICE HISTORY API (Standard JSON Response)
// =============================================================================
export const getBillingHistory = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.user?.id;

  const payments = await Payment.find({ user: userId, status: "captured" })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  return res.status(200).json({
    success: true,
    message: "Billing history retrieved successfully.",
    payments: payments || [],
  });
});
