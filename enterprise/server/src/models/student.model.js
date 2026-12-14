import mongoose from "mongoose";

const StudentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    studentCode: { type: String, required: true, trim: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    // Common Core flexible academic structure
    className: { type: String }, // e.g. "Grade 10" (Schools)
    section: { type: String },   // e.g. "Section A" (Schools)
    batch: { type: String },     // e.g. "Batch 2026" (Colleges / Institutes)
    semester: { type: String },  // e.g. "Semester 3" (Universities / Colleges)
    dateOfBirth: { type: String },
    gender: { type: String },
    address: { type: String },
    guardianName: { type: String },
    guardianPhone: { type: String },
    guardianEmail: { type: String },
    admissionDate: { type: String },
    status: { type: String, required: true, default: "active" }, // active | inactive | graduated | suspended
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

StudentSchema.index({ institutionId: 1, studentCode: 1 }, { unique: true });
StudentSchema.index({ institutionId: 1 });
StudentSchema.index({ departmentId: 1 });

export const Student = mongoose.model("Student", StudentSchema);
