import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { User } from "../models/user.model.js";
import { Institution } from "../models/institution.model.js";
import { PasswordReset } from "../models/passwordReset.model.js";
import { ensureBootstrap } from "../services/bootstrap.js";
import { ApiError, COOKIE_NAME, rateLimit } from "../utils/http.js";
import { logActivity } from "../services/services.js";
import { sendPasswordResetEmail } from "../services/email.service.js";

const JWT_SECRET = process.env.JWT_SECRET || "ricozedu-development-secret-change-me-in-production";

export async function login(req, res) {
  await ensureBootstrap();
  rateLimit(req, "login", 15, 60_000);
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, "Email and password are required");

  const user = await User.findOne({ email: email.toLowerCase().trim() }).populate("institutionId");
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) throw new ApiError(401, "Invalid email or password");
  if (user.status !== "active") throw new ApiError(403, "This account has been suspended");
  if (user.institutionId && user.institutionId.status === "suspended") {
    throw new ApiError(403, "Your institution's account is suspended. Please contact RicozEdu support.");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = jwt.sign({ uid: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  await logActivity(
    { id: user._id.toString(), institutionId: user.institutionId?._id?.toString() },
    "User logged in",
    "user",
    user.email,
    user.institutionId?._id?.toString()
  );

  return res.json({
    success: true,
    data: { id: user._id, name: user.name, role: user.role },
  });
}

export async function logout(req, res) {
  res.cookie(COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res.json({ success: true, data: { ok: true } });
}

export async function register(req, res) {
  await ensureBootstrap();
  rateLimit(req, "register", 10, 60_000);
  const { name, email, password, institutionName, code, type, billingCycle } = req.body;
  if (!name || !email || !password || !institutionName || !code) {
    throw new ApiError(400, "All required fields must be filled");
  }

  const existingInst = await Institution.findOne({ code: code.toUpperCase() });
  if (existingInst) throw new ApiError(409, "An institution with this code already exists");

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) throw new ApiError(409, "A user with this email already exists");

  const inst = await Institution.create({
    name: institutionName,
    code: code.toUpperCase(),
    type: type || "college",
    billingCycle: billingCycle || "monthly",
    status: "active",
    plan: "trial",
  });

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    institutionId: inst._id,
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "institution_admin",
    status: "active",
  });

  const token = jwt.sign({ uid: user._id.toString() }, JWT_SECRET, { expiresIn: "7d" });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  await logActivity({ id: user._id.toString(), institutionId: inst._id.toString() }, "Institution registered", "institution", inst.name, inst._id.toString());

  return res.json({
    success: true,
    data: { id: user._id, name: user.name, role: user.role },
  });
}

export async function forgotPassword(req, res) {
  await ensureBootstrap();
  rateLimit(req, "forgot-password", 5, 60_000);
  const { email } = req.body;
  if (!email) throw new ApiError(400, "Email is required");

  const user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = await bcrypt.hash(rawToken, 10);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 3600 * 1000); // 1 hour
    await PasswordReset.create({ userId: user._id, tokenHash, otp, expiresAt });

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:3000";
    const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

    try {
      await sendPasswordResetEmail(user.email, resetUrl, otp);
    } catch (e) {
      console.error("[email] failed to send password reset email:", e.message);
      console.log(`[auth] DEV/TEST OTP for ${user.email}: ${otp}`);
    }
  }
  return res.json({ success: true, data: { message: "If an account with that email exists, reset instructions and OTP have been sent." } });
}

export async function resetPassword(req, res) {
  await ensureBootstrap();
  rateLimit(req, "reset-password", 10, 60_000);
  const { token, otp, email, password } = req.body;
  if ((!token && !otp) || !email || !password) throw new ApiError(400, "Invalid request");

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new ApiError(400, "Invalid or expired reset token or OTP");

  const resets = await PasswordReset.find({ userId: user._id, usedAt: null, expiresAt: { $gt: new Date() } });
  let validRecord = null;
  for (const r of resets) {
    if (otp && r.otp && r.otp.trim() === otp.trim()) {
      validRecord = r;
      break;
    }
    if (token && (await bcrypt.compare(token, r.tokenHash))) {
      validRecord = r;
      break;
    }
  }
  if (!validRecord) throw new ApiError(400, "Invalid or expired reset token or OTP");

  user.passwordHash = await bcrypt.hash(password, 10);
  await user.save();

  validRecord.usedAt = new Date();
  await validRecord.save();

  return res.json({ success: true, data: { message: "Password updated successfully" } });
}
