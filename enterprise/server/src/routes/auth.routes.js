import { Router } from "express";
import { login, logout, register, forgotPassword, resetPassword } from "../controllers/auth.controller.js";
import { asyncHandler } from "../utils/http.js";

const router = Router();

router.post("/login", asyncHandler(login));
router.post("/logout", asyncHandler(logout));
router.post("/register", asyncHandler(register));
router.post("/forgot-password", asyncHandler(forgotPassword));
router.post("/reset-password", asyncHandler(resetPassword));

export const authRoutes = router;
