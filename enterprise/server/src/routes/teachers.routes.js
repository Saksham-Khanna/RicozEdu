import { Router } from "express";
import { listTeachers, createTeacher, getTeacher, updateTeacher } from "../controllers/teachers.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", listTeachers);
router.post("/", createTeacher);
router.get("/:id", getTeacher);
router.put("/:id", updateTeacher);

export const teachersRoutes = router;
