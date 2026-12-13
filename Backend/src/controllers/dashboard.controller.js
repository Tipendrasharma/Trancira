import User from "../models/user.model.js";

export async function getDashboardCredits(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select("subscription credits")
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.json({
      success: true,
      data: {
        subscription: user.subscription,
        credits: user.credits,
      },
    });
  } catch (err) {
    next(err);
  }
}