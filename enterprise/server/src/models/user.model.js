import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution" },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true }, // super_admin | institution_admin | teacher | student | parent
    phone: { type: String },
    bio: { type: String },
    status: { type: String, required: true, default: "active" }, // active | suspended
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

UserSchema.index({ institutionId: 1, role: 1 });
UserSchema.index({ email: 1 });

export const User = mongoose.model("User", UserSchema);
