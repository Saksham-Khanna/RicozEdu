import { Router } from "express";
import { authenticateToken, asyncHandler, ApiError } from "../utils/http.js";
import { Institution } from "../models/institution.model.js";
import { User } from "../models/user.model.js";
import { logActivity } from "../services/services.js";

const router = Router();
router.use(authenticateToken);

router.post("/checkout", asyncHandler(async (req, res) => {
  const { plan, billingCycle } = req.body;
  if (!["standard", "premium"].includes(plan)) {
    throw new ApiError(400, "Invalid subscription plan");
  }

  const user = await User.findById(req.user.uid).populate("institutionId");
  if (!user || !user.institutionId) {
    throw new ApiError(403, "Institution context required for subscription upgrade");
  }

  const instId = user.institutionId._id;
  const pricing = {
    standard: { monthly: 99, yearly: 990 },
    premium: { monthly: 299, yearly: 2990 },
  };

  const amount = pricing[plan][billingCycle || "monthly"];
  const sessionId = `cs_test_${Math.random().toString(36).substring(2, 15)}`;

  return res.json({
    success: true,
    data: {
      sessionId,
      plan,
      billingCycle: billingCycle || "monthly",
      amount,
      currency: "USD",
      checkoutUrl: `/api/payments/verify?session_id=${sessionId}&plan=${plan}&cycle=${billingCycle || "monthly"}&inst=${instId}`,
    },
  });
}));

router.get("/verify", asyncHandler(async (req, res) => {
  const { session_id, plan, cycle, inst } = req.query;
  if (!session_id || !plan || !inst) {
    throw new ApiError(400, "Invalid payment verification parameters");
  }

  const subscriptionEnds = new Date();
  if (cycle === "yearly") {
    subscriptionEnds.setFullYear(subscriptionEnds.getFullYear() + 1);
  } else {
    subscriptionEnds.setMonth(subscriptionEnds.getMonth() + 1);
  }

  await Institution.findByIdAndUpdate(inst, {
    plan,
    billingCycle: cycle || "monthly",
    subscriptionEnds,
    status: "active",
  });

  await logActivity(
    { id: req.user.uid, institutionId: inst },
    `Upgraded subscription to ${plan} (${cycle || "monthly"})`,
    "institution",
    inst,
    inst
  );

  return res.redirect("/institution?upgraded=true");
}));

export const paymentRoutes = router;
