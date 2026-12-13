// File: backend/src/services/payment.service.js

import Payment from '../models/payment.model.js';
import { detectUserCountry } from '../utils/geo.utils.js';
import { PRICING_CONFIG, PLANS, CURRENCIES, calculatePayg } from '../config/pricing.js';
import { createRazorpayOrder } from '../providers/razorpay.provider.js';
import { createDodoCheckout } from '../providers/dodo.provider.js';
import { ApiError } from '../utils/ApiError.js';

export const createOrderService = async ({ planId, hours = 1, user, req }) => {
  // 1. Safe User ID Resolution (id OR _id)
  const userId = user?.id || user?._id;
  if (!userId) {
    throw new ApiError(401, "User authentication required to initiate checkout.");
  }

  // 2. Detect Country securely on Backend
  const countryCode = detectUserCountry(req);
  const isIndia = countryCode === 'IN';
  const currency = isIndia ? CURRENCIES.INR : CURRENCIES.USD;
  const provider = isIndia ? 'razorpay' : 'dodo';

  let amount = 0;
  let subunitAmount = 0; // Paise or Cents
  let billingCycle = 'monthly';
  let metadata = { hours: 1 };

  // 3. Server-side allowlisted price resolution
  if (planId === PLANS.PRO_MONTHLY) {
    const cfg = PRICING_CONFIG[PLANS.PRO_MONTHLY].prices[currency];
    amount = cfg.amount;
    subunitAmount = isIndia ? cfg.paise : cfg.cents;
    billingCycle = 'monthly';
  } else if (planId === PLANS.PRO_YEARLY) {
    const cfg = PRICING_CONFIG[PLANS.PRO_YEARLY].prices[currency];
    amount = cfg.amount;
    subunitAmount = isIndia ? cfg.paise : cfg.cents;
    billingCycle = 'yearly';
  } else if (planId === PLANS.PAYG) {
    const payg = calculatePayg(hours, currency);
    amount = payg.totalAmount;
    subunitAmount = isIndia ? amount * 100 : amount * 100;
    billingCycle = 'one_time';
    metadata = { hours: payg.hours, totalMinutes: payg.totalMinutes };
  } else {
    throw new ApiError(400, 'Invalid subscription plan selected.');
  }

  let orderId = '';
  let checkoutUrl = null;

  // 4. Initiate Gateway Order
  if (provider === 'razorpay') {
    // Crash Defense: Safely extract last 4 characters of userId
    const userSuffix = userId.toString().slice(-4);
    const receipt = `rcpt_${Date.now()}_${userSuffix}`;

    const rzpOrder = await createRazorpayOrder({
      amountInPaise: subunitAmount,
      currency: 'INR',
      receipt,
      notes: { userId: userId.toString(), planId },
    });
    orderId = rzpOrder.id;
  } else {
    // Dodo Payments Checkout Session
    const dodoSession = await createDodoCheckout({
      amountInCents: subunitAmount,
      currency: 'USD',
      customer: { email: user.email, name: user.fullName || 'Valued User' },
      metadata: { userId: userId.toString(), planId, hours },
    });
    orderId = dodoSession.session_id || `dodo_${Date.now()}`;
    checkoutUrl = dodoSession.checkout_url;
  }

  // 5. Save Pending Payment in DB with safe userId
  await Payment.create({
    user: userId,
    provider,
    orderId,
    country: countryCode,
    plan: planId,
    billingCycle,
    amount,
    currency,
    status: 'pending',
    metadata,
  });

  return {
    provider,
    orderId,
    amount,
    currency,
    checkoutUrl,
    keyId: provider === 'razorpay' ? process.env.RAZORPAY_KEY_ID : undefined,
  };
};