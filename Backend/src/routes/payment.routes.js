// File: backend/src/routes/payment.routes.js

import express from "express";
import { 
  getPublicPricing, 
  createOrder, 
  verifyRazorpayPayment, 
  getBillingHistory,
} from "../controllers/payment.controller.js";
import { 
  handleRazorpayWebhook, 
  handleDodoWebhook 
} from "../controllers/paymentWebhook.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();

// =============================================================================
// 1. PUBLIC ROUTES (No Login Required)
// =============================================================================
// Public localized pricing config based on IP
router.get("/pricing", getPublicPricing);

// Cryptographically signed webhooks (Must receive raw body)
router.post(
  "/webhook/razorpay",
  express.raw({ type: "application/json" }),
  handleRazorpayWebhook
);

router.post(
  "/webhook/dodo",
  express.raw({ type: "application/json" }),
  handleDodoWebhook
);

// =============================================================================
// 2. PROTECTED ROUTES (Login Session Required)
// =============================================================================
// Checkout initialization
router.post("/create-order", authenticate, createOrder);

// Instant Razorpay verification on popup complete
router.post("/verify-razorpay", authenticate, verifyRazorpayPayment);

// User Invoices & Billing History
router.get("/history", authenticate, getBillingHistory);


export default router;