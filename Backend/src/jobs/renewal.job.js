import cron from "node-cron";
import User from "../models/user.model.js";
import CreditEngine from "../services/creditEngine.service.js";

export function startRenewalJob() {
  // Every day at 2:00 AM
  cron.schedule("0 2 * * *", async () => {
    try {
      console.log("🔄 Running monthly credit renewal...");

      const today = new Date();

      const users = await User.find({
        "subscription.status": "active",
        "subscription.plan": {
          $in: ["pro_monthly", "pro_yearly"],
        },
      });

      for (const user of users) {
        if (!user.subscription?.renewalDate) continue;

        if (today >= user.subscription.renewalDate) {
          await CreditEngine.renewSubscriptionCredits(user._id);

          const nextRenewal = new Date(user.subscription.renewalDate);

          if (user.subscription.plan === "pro_monthly") {
            nextRenewal.setMonth(nextRenewal.getMonth() + 1);
          } else {
            nextRenewal.setFullYear(nextRenewal.getFullYear() + 1);
          }

          user.subscription.renewalDate = nextRenewal;

          await user.save();

          console.log(
            `✅ Credits renewed for ${user.email}`
          );
        }
      }
    } catch (err) {
      console.error("Renewal Job Error:", err);
    }
  });
}