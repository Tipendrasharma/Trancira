// File: backend/src/providers/dodo.provider.js

import crypto from 'crypto';
import { ApiError } from '../utils/ApiError.js';

const DODO_BASE_URL = process.env.DODO_PAYMENTS_BASE_URL || 'https://test.dodopayments.com';
const DODO_API_KEY = process.env.DODO_PAYMENTS_API_KEY;

// 1. Create Dodo Checkout Session
export const createDodoCheckout = async ({ amountInCents, currency = 'USD', customer, metadata = {} }) => {
  try {
    const response = await fetch(`${DODO_BASE_URL}/checkouts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${DODO_API_KEY}`,
      },
      body: JSON.stringify({
        billing_currency: currency,
        total_amount: Math.round(amountInCents),
        customer: {
          email: customer.email,
          name: customer.name || 'Valued Customer',
        },
        metadata,
        return_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard/pricing?payment=success`,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to create Dodo checkout');
    }

    return data; // contains checkout_url and session_id
  } catch (err) {
    console.error('❌ Dodo Checkout Error:', err);
    throw new ApiError(500, `Dodo Checkout Error: ${err.message}`);
  }
};

// 2. Cryptographic Webhook Signature Verification
export const verifyDodoSignature = (rawPayload, signature) => {
  const secret = process.env.DODO_PAYMENTS_WEBHOOK_KEY;
  if (!secret) return true; // development bypass if key pending

  try {
    const hmac = crypto.createHmac('sha256', secret);
    const digest = hmac.update(rawPayload).digest('hex');
    return digest === signature;
  } catch {
    return false;
  }
};