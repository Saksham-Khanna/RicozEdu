import { Router } from "express";
import { listNotifications, markNotificationRead } from "../controllers/notifications.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", listNotifications);
router.post("/:id/read", markNotificationRead);

export const notificationsRoutes = router;
