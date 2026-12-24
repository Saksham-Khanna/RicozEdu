import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { ensureBootstrap } from "./services/bootstrap.js";
import { handleError } from "./utils/http.js";

import { authRoutes } from "./routes/auth.routes.js";
import { meRoutes } from "./routes/me.routes.js";
import { dashboardRoutes } from "./routes/dashboard.routes.js";
import { institutionsRoutes } from "./routes/institutions.routes.js";
import { studentsRoutes } from "./routes/students.routes.js";
import { teachersRoutes } from "./routes/teachers.routes.js";
import { departmentsRoutes } from "./routes/departments.routes.js";
import { coursesRoutes } from "./routes/courses.routes.js";
import { examsRoutes } from "./routes/exams.routes.js";
import { assignmentsRoutes } from "./routes/assignments.routes.js";
import { submissionsRoutes } from "./routes/submissions.routes.js";
import { attendanceRoutes } from "./routes/attendance.routes.js";
import { materialsRoutes } from "./routes/materials.routes.js";
import { notificationsRoutes } from "./routes/notifications.routes.js";
import { reportsRoutes } from "./routes/reports.routes.js";
import { sessionsRoutes } from "./routes/sessions.routes.js";
import { subjectsRoutes } from "./routes/subjects.routes.js";
import { healthRoutes } from "./routes/health.routes.js";
import { storageRoutes } from "./routes/storage.routes.js";
import { backupRoutes } from "./routes/backup.routes.js";
import { paymentRoutes } from "./routes/payment.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim()).filter(Boolean)
  : (process.env.NODE_ENV === "production" ? false : true);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin && process.env.NODE_ENV !== "production") return callback(null, true);
      if (corsOrigins === true) return callback(null, true);
      if (Array.isArray(corsOrigins) && corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV === "production") {
        return callback(new Error("CORS policy violation: Origin not allowed"), false);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json());

// Simple cookie parser middleware
app.use((req, res, next) => {
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    req.cookies = Object.fromEntries(
      cookieHeader.split("; ").map((c) => {
        const [key, ...v] = c.split("=");
        return [key, decodeURIComponent(v.join("="))];
      })
    );
  } else {
    req.cookies = {};
  }
  next();
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/institutions", institutionsRoutes);
app.use("/api/students", studentsRoutes);
app.use("/api/teachers", teachersRoutes);
app.use("/api/departments", departmentsRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/exams", examsRoutes);
app.use("/api/assignments", assignmentsRoutes);
app.use("/api/submissions", submissionsRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/materials", materialsRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/sessions", sessionsRoutes);
app.use("/api/subjects", subjectsRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/storage", storageRoutes);
app.use("/api/backup", backupRoutes);
app.use("/api/payments", paymentRoutes);

app.use(handleError);

export { app };

let server;
async function start() {
  await connectDB();
  await ensureBootstrap();
  server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[server] RicozEdu API running on port ${PORT}`);
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`[server] Port ${PORT} is already in use. Please terminate any other running backend instances.`);
      process.exit(1);
    } else {
      throw err;
    }
  });
}

const shutdown = async (signal) => {
  console.log(`[server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      console.log("[server] HTTP server closed.");
      try {
        await mongoose.connection.close(false);
        console.log("[server] Mongoose connection closed.");
      } catch (err) {
        console.error("[server] Error closing Mongoose connection:", err);
      }
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

if (process.env.NODE_ENV !== "test") {
  start();
}
