import { User } from "../models/user.model.js";
import { ApiError } from "../utils/http.js";
import bcrypt from "bcryptjs";
import { logActivity } from "../services/services.js";

export async function getMe(req, res) {
  return res.json({ success: true, data: req.user });
}

export async function updateMe(req, res) {
  const { name, phone, bio, currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (bio !== undefined) user.bio = bio;

  if (currentPassword && newPassword) {
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new ApiError(400, "Current password is incorrect");
    if (newPassword.length < 8) throw new ApiError(400, "New password must be at least 8 characters");
    user.passwordHash = await bcrypt.hash(newPassword, 10);
  }

  await user.save();
  await logActivity(req.user, "Updated profile", "user", user.email);

  return res.json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      bio: user.bio,
    },
  });
}
