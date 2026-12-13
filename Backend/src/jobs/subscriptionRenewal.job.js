import cron from "node-cron";
import User from "../models/user.model.js";
import CreditEngine from "../services/creditEngine.service.js";

export function startSubscriptionRenewalJob() {
  cron.schedule(
    "0 2 * * *",
    async () => {
      console.log("🔄 Running subscription renewal job...");

      try {
        const users = await User.find({
          "subscription.status": "active",
          "subscription.plan": {
            $in: ["pro_monthly", "pro_yearly"],
          },
          "subscription.nextRenewalDate": {
            $lte: new Date(),
          },
        });

      const updated = await User.findOneAndUpdate(
    {
        _id: user._id,

        "subscription.renewalDate": {
            $lte: new Date(),
        },

        $or: [
            {
                "subscription.lastRenewalAt": {
                    $exists: false,
                },
            },
            {
                "subscription.lastRenewalAt": {
                    $lt: renewalDate,
                },
            },
        ],
    },
    {
        $set: {
            "credits.totalMinutes": 600,
            "credits.usedMinutes": 0,
            "credits.remainingMinutes": 600,

            "subscription.lastRenewalAt": new Date(),

            "subscription.renewalDate": (() => {
                const d = new Date(renewalDate);
                d.setMonth(d.getMonth() + 1);
                return d;
            })(),
        },
    },
    {
        new: true,
    }
);

if (updated) {
    console.log(`✅ Renewed ${updated.email}`);
}

        console.log(`Finished. Renewed ${users.length} users.`);
      } catch (err) {
        console.error(err);
      }
    },
    {
      timezone: "Asia/Kolkata",
      noOverlap: true,
    }
  );
}