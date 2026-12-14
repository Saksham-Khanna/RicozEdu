import { Router } from "express";
import { listExams, createExam, getExam, updateExamResults, publishExam } from "../controllers/exams.controller.js";
import { authenticateToken } from "../utils/http.js";
import { checkModule } from "../middleware/moduleGuard.js";

const router = Router();
router.use(authenticateToken);
router.use(checkModule("exams"));

router.get("/", listExams);
router.post("/", createExam);
router.get("/:id", getExam);
router.post("/:id/results", updateExamResults);
router.post("/:id/publish", publishExam);

export const examsRoutes = router;
