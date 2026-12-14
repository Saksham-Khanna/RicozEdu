import { Router } from "express";
import { listStudents, createStudent, getStudent, updateStudent, importStudents } from "../controllers/students.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", asyncHandler(listStudents));
router.post("/", asyncHandler(createStudent));
router.post("/import", asyncHandler(importStudents));
router.get("/:id", asyncHandler(getStudent));
router.put("/:id", asyncHandler(updateStudent));

export const studentsRoutes = router;
