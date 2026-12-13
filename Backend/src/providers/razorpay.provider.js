// File: backend/src/providers/razorpay.provider.js

import Razorpay from 'razorpay';
import crypto from 'crypto';
import { ApiError } from '../utils/ApiError.js';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder',
});

// 1. Create Order ID in Razorpay
export const createRazorpayOrder = async ({ amountInPaise, currency = 'INR', receipt, notes = {} }) => {
  try {
    const options = {
      amount: Math.round(amountInPaise),
      currency,
      receipt,
      notes,
    };
    return await razorpay.orders.create(options);
  } catch (err) {
    console.error('❌ Razorpay Order Creation Failed:', err);
    throw new ApiError(500, `Razorpay Order Error: ${err.message}`);
  }
};

// 2. Cryptographic Webhook Signature Verification
export const verifyRazorpaySignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    throw new ApiError(500, 'RAZORPAY_WEBHOOK_SECRET is not configured.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  return expectedSignature === signature;
};