import User from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";

// ============================================================================
// CREDIT CONFIG
// ============================================================================

export const CREDIT_LIMITS = {
  FREE: 10, // minutes

  PRO_MONTHLY: 600,

  PRO_YEARLY: 600,
};

// ============================================================================
// INTERNAL HELPERS
// ============================================================================

function normalizeMinutes(minutes) {
  const value = Number(minutes);

  if (!Number.isFinite(value) || value <= 0) {
    throw new ApiError(400, "Invalid credit amount.");
  }

  return Math.ceil(value);
}

// ============================================================================
// 1. ALLOCATE FREE CREDITS (One Time)
// ============================================================================

export async function allocateFreeCredits(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  if (user.credits && Number(user.credits.totalMinutes) > 0) {
    return user;
  }

  user.subscription = {
    plan: "free",
    status: "active",
  };

  user.credits = {
    totalMinutes: CREDIT_LIMITS.FREE,
    usedMinutes: 0,
    remainingMinutes: CREDIT_LIMITS.FREE,
  };

  await user.save();

  return user;
}


// ========================================================

class CreditEngine {
  // ------------------------------------------------------
  // Return latest credits
  // ------------------------------------------------------
  static async getCredits(userId) {
    const user = await User.findById(userId).select("credits subscription");

    if (!user) {
      throw new ApiError(404, "User not found.");
    }

  return {
    subscription: user.subscription ?? {},
    credits: user.credits ?? {
        totalMinutes: 0,
        usedMinutes: 0,
        remainingMinutes: 0,
    },
};
  }

  // ------------------------------------------------------
  // Check available minutes
  // ------------------------------------------------------
  static async hasEnoughCredits(userId, requiredMinutes) {
    const user = await User.findById(userId).select("credits");

    if (!user) {
      throw new ApiError(404, "User not found.");
    }

    const remaining = user.credits?.remainingMinutes ?? 0;

return remaining >= requiredMinutes;
  }

  // ------------------------------------------------------
  // Deduct minutes
  // ------------------------------------------------------
 static async deductCredits(userId, minutes) {
    minutes = normalizeMinutes(minutes);

    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            "credits.remainingMinutes": { $gte: minutes },
        },
        {
            $inc: {
                "credits.remainingMinutes": -minutes,
                "credits.usedMinutes": minutes,
            },
        },
        {
            returnDocument: "after",
        }
    );

    if (!user) {
        throw new ApiError(
            403,
            "Insufficient transcription credits."
        );
    }

    return user.credits;
}

  // ------------------------------------------------------
  // Add credits
  // Used after payment or renewal
  // ------------------------------------------------------
  static async addCredits(userId, minutes) {
    const user = await User.findById(userId);
 

    if (!user) {
      throw new ApiError(404, "User not found.");
    }
    if (!user.credits) {
    user.credits = {
        totalMinutes: 0,
        usedMinutes: 0,
        remainingMinutes: 0,
    };
}

    user.credits.totalMinutes += minutes;
    user.credits.remainingMinutes += minutes;

    await user.save();

    return user.credits;
  }

  // ------------------------------------------------------
  // Reset monthly credits
  // Used by renewal scheduler
  // ------------------------------------------------------
  static async resetMonthlyCredits(userId, monthlyMinutes) {
    const user = await User.findById(userId);

    if (!user) {
      throw new ApiError(404, "User not found.");
    }
    if (!user.credits) {
    user.credits = {
        totalMinutes: 0,
        usedMinutes: 0,
        remainingMinutes: 0,
    };
}

    user.credits.totalMinutes = monthlyMinutes;
    user.credits.usedMinutes = 0;
    user.credits.remainingMinutes = monthlyMinutes;

    await user.save();

    return user.credits;
  }
  // ------------------------------------------------------
  // Monthly Renewal (Production Safe)
  // ------------------------------------------------------
  static async renewMonthlyCredits(user) {
    if (!user) {
      throw new ApiError(404, "User not found.");
    }

    let monthlyMinutes = 0;

    switch (user.subscription?.plan) {
      case "pro_monthly":
        monthlyMinutes = CREDIT_LIMITS.PRO_MONTHLY;
        break;

      case "pro_yearly":
        monthlyMinutes = CREDIT_LIMITS.PRO_YEARLY;
        break;

      default:
        return user;
    }

    user.credits.totalMinutes = monthlyMinutes;
    user.credits.usedMinutes = 0;
    user.credits.remainingMinutes = monthlyMinutes;

    // Next renewal date = +1 month
    const next = new Date();
    next.setMonth(next.getMonth() + 1);

    user.subscription.nextRenewalDate = next;

    await user.save();

    return user;
  }
}

export default CreditEngine;
