import User from "../models/user.model.js";
import Payment from "../models/payment.model.js";

import CreditEngine from "./creditEngine.service.js";

import { ApiError } from "../utils/ApiError.js";

import {
  PLANS,
  PRICING_CONFIG,
} from "../config/pricing.js";

export async function allocateCreditsAndFulfill({
  orderId,
  paymentId,
  provider,
  signature,
}) {
  const payment = await Payment.findOne({
  orderId,
  provider,
});

if (!payment) {
  throw new ApiError(
    404,
    "Payment record not found."
  );
}
if (payment.status === "captured") {
  const user = await User.findById(payment.user);

  return user;
}
const user = await User.findById(payment.user);

if (!user) {
  throw new ApiError(
    404,
    "User not found."
  );
}

let allocatedMinutes = 0;

switch (payment.plan) {
  case PLANS.PRO_MONTHLY: {
    allocatedMinutes =
     PRICING_CONFIG[PLANS.PRO_MONTHLY].quotaMinutes

 

    user.subscription = {
      plan: PLANS.PRO_MONTHLY,
      status: "active",
      billingCycle: "monthly",
      provider,
      startedAt: new Date(),
      renewalDate: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ),
      
    };
       await CreditEngine.resetMonthlyCredits(
      user._id,
      allocatedMinutes
    );

    break;
  }

  case PLANS.PRO_YEARLY: {
    allocatedMinutes =
     PRICING_CONFIG[PLANS.PRO_YEARLY].quotaMinutes
 
    console.log("Plan:", payment.plan);
console.log("Allocated:", allocatedMinutes);

    user.subscription = {
      plan: PLANS.PRO_YEARLY,
      status: "active",
      billingCycle: "yearly",
      provider,
      startedAt: new Date(),
      renewalDate: new Date(
        Date.now() + 365 * 24 * 60 * 60 * 1000
      ),
    };
       await CreditEngine.resetMonthlyCredits(
      user._id,
      allocatedMinutes
    );

    break;
  }

  case PLANS.PAYG: {
    allocatedMinutes =
      payment.metadata.totalMinutes;

    await CreditEngine.addCredits(
      user._id,
      allocatedMinutes
    );
    user.subscription = {
    plan: PLANS.PAYG,
    status: "active",
    provider,
    startedAt: new Date(),
};

    break;
  }

  default:
    throw new ApiError(
      400,
      "Unknown payment plan."
    );
}

// ==========================================
// Mark payment as captured
// ==========================================

payment.status = "captured";
payment.paymentId = paymentId;

if (signature) {
  payment.signature = signature;
}

payment.capturedAt = new Date();

await payment.save();
await user.save();
const updatedUser = await User.findById(user._id).select(
  "-password -refreshToken"
);

return updatedUser;

}