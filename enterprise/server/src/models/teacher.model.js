import mongoose from "mongoose";

const TeacherSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    employeeCode: { type: String, required: true, trim: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    qualification: { type: String },
    specialization: { type: String },
    experienceYears: { type: Number, required: true, default: 0 },
    employmentStatus: { type: String, required: true, default: "active" }, // active | on_leave | resigned
    joinDate: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

TeacherSchema.index({ institutionId: 1, employeeCode: 1 }, { unique: true });

export const Teacher = mongoose.model("Teacher", TeacherSchema);
