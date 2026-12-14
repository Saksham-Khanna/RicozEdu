import { Router } from "express";
import { listSessions, createSession } from "../controllers/sessions.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", listSessions);
router.post("/", createSession);

export const sessionsRoutes = router;
