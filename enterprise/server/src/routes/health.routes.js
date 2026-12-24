import { Router } from "express";
import mongoose from "mongoose";

const router = Router();
router.get("/", (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatusMap = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };

  const health = {
    status: dbState === 1 ? "healthy" : "degraded",
    database: dbStatusMap[dbState] || "unknown",
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  };

  const statusCode = health.status === "healthy" ? 200 : 503;
  res.status(statusCode).json({ success: health.status === "healthy", data: health });
});

export const healthRoutes = router;
