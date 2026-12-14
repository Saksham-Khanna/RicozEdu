import { Router } from "express";
import { updateSubject } from "../controllers/subjects.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.put("/:id", updateSubject);

export const subjectsRoutes = router;
