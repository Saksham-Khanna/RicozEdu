import { Router } from "express";
import { getDashboard, getAtRiskStudents, sendAttendanceWarning } from "../controllers/dashboard.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);
router.get("/", asyncHandler(getDashboard));
router.get("/at-risk", asyncHandler(getAtRiskStudents));
router.post("/warning", asyncHandler(sendAttendanceWarning));

export const dashboardRoutes = router;
