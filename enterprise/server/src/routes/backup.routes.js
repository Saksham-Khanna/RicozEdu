import { Router } from "express";
import { authenticateToken, asyncHandler, ApiError } from "../utils/http.js";
import { exportDatabaseBackup, restoreDatabaseBackup } from "../services/backup.service.js";
import { User } from "../models/user.model.js";

const router = Router();
router.use(authenticateToken);

router.get("/export", asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.uid);
  if (!user || !["super_admin", "institution_admin"].includes(user.role)) {
    throw new ApiError(403, "Unauthorized access to database backup");
  }
  const backup = await exportDatabaseBackup();
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", `attachment; filename="ricozedu-backup-${Date.now()}.json"`);
  return res.json(backup);
}));

router.post("/restore", asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.uid);
  if (!user || user.role !== "super_admin") {
    throw new ApiError(403, "Only super administrators can restore database backups");
  }
  const backupData = req.body;
  const result = await restoreDatabaseBackup(backupData);
  return res.json({ success: true, data: result });
}));

export const backupRoutes = router;
