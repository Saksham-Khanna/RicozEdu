import { Router } from "express";
import { gradeSubmission } from "../controllers/submissions.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.put("/:id", gradeSubmission);

export const submissionsRoutes = router;
