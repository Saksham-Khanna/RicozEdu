import { Router } from "express";
import { listAttendance, markAttendance, attendanceSummary } from "../controllers/attendance.controller.js";
import { authenticateToken } from "../utils/http.js";
import { checkModule } from "../middleware/moduleGuard.js";

const router = Router();
router.use(authenticateToken);
router.use(checkModule("attendance"));

router.get("/", listAttendance);
router.post("/", markAttendance);
router.get("/summary", attendanceSummary);

export const attendanceRoutes = router;
