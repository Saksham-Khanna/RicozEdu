import { Router } from "express";
import { listAssignments, createAssignment, getAssignment, submitAssignment } from "../controllers/assignments.controller.js";
import { authenticateToken } from "../utils/http.js";
import { checkModule } from "../middleware/moduleGuard.js";
import { uploadSingle } from "../utils/upload.js";

const router = Router();
router.use(authenticateToken);
router.use(checkModule("assignments"));

router.get("/", listAssignments);
router.post("/", createAssignment);
router.get("/:id", getAssignment);
router.post("/:id/submissions", uploadSingle, submitAssignment);

export const assignmentsRoutes = router;
