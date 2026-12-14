import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { Institution } from "../models/institution.model.js";

const JWT_SECRET = process.env.JWT_SECRET || "ricozedu-development-secret-change-me-in-production";
export const COOKIE_NAME = "ricoz_token";

export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function ok(res, data, meta, status = 200) {
  return res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
}

export function fail(res, status, message, fields) {
  return res.status(status).json({ success: false, error: { message, fields } });
}

export function handleError(err, req, res, next) {
  if (err instanceof ApiError) {
    return fail(res, err.status, err.message, err.fields);
  }
  if (err.name === "ZodError" || err.issues) {
    const fields = {};
    for (const issue of err.issues || []) {
      const key = issue.path.join(".") || "_";
      if (!fields[key]) fields[key] = issue.message;
    }
    const first = Object.entries(fields)[0];
    return fail(res, 422, first ? `${first[0] === "_" ? "" : first[0] + ": "}${first[1]}` : "Validation failed", fields);
  }
  if (err.code === 11000) {
    return fail(res, 409, "A record with the same unique value already exists");
  }
  console.error("[api error]", err);
  return fail(res, 500, "Something went wrong on the server");
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export async function authenticateToken(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME] || req.headers.authorization?.replace("Bearer ", "");
    if (!token) {
      return fail(res, 401, "Authentication required");
    }
    const payload = jwt.verify(token, JWT_SECRET);
    const uid = payload.uid;
    if (!uid) return fail(res, 401, "Invalid token");

    const user = await User.findById(uid).populate("institutionId");
    if (!user || user.status !== "active") {
      return fail(res, 401, "User not found or suspended");
    }
    if (user.institutionId && user.institutionId.status === "suspended") {
      return fail(res, 403, "Your institution's account is suspended.");
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      institutionId: user.institutionId ? user.institutionId._id.toString() : null,
      institutionName: user.institutionId ? user.institutionId.name : null,
    };
    next();
  } catch (e) {
    return fail(res, 401, "Invalid or expired token");
  }
}

export function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return fail(res, 401, "Authentication required");
    if (roles !== "any" && !roles.includes(req.user.role)) {
      return fail(res, 403, "You do not have permission to perform this action");
    }
    next();
  };
}

export function paging(query, defLimit = 10) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || defLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function pageMeta(total, page, limit) {
  return { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

// Simple rate limiter
const hits = new Map();
export function rateLimit(req, key, max, windowMs) {
  const ip = req.ip || req.headers["x-forwarded-for"] || "local";
  const k = `${key}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) throw new ApiError(429, "Too many requests. Please try again later.");
  arr.push(now);
  hits.set(k, arr);
}
