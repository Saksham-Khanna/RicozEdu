import { Router } from "express";
import { listCourses, createCourse, getCourse, updateCourse, listCourseSubjects, createCourseSubject, listCourseEnrolments, enrolStudent } from "../controllers/courses.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", listCourses);
router.post("/", createCourse);
router.get("/:id", getCourse);
router.put("/:id", updateCourse);
router.get("/:id/subjects", listCourseSubjects);
router.post("/:id/subjects", createCourseSubject);
router.get("/:id/enrolments", listCourseEnrolments);
router.post("/:id/enrolments", enrolStudent);

export const coursesRoutes = router;
