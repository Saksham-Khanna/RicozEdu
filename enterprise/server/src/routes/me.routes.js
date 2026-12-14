import { Router } from "express";
import { getMe, updateMe } from "../controllers/me.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", asyncHandler(getMe));
router.put("/", asyncHandler(updateMe));

export const meRoutes = router;
