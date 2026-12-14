import { Router } from "express";
import { getReports, getStudentReportCard, getAttendanceReport } from "../controllers/reports.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";
import { checkModule } from "../middleware/moduleGuard.js";

const router = Router();
router.use(authenticateToken);
router.use(checkModule("reports"));
router.get("/", asyncHandler(getReports));
router.get("/report-card", asyncHandler(getStudentReportCard));
router.get("/attendance-report", asyncHandler(getAttendanceReport));

export const reportsRoutes = router;
