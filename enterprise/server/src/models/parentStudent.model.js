import mongoose from "mongoose";

const ParentStudentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
    parentUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    relationship: { type: String, required: true, default: "guardian" },
  },
  { timestamps: false }
);

ParentStudentSchema.index({ parentUserId: 1, studentId: 1 }, { unique: true });

export const ParentStudent = mongoose.model("ParentStudent", ParentStudentSchema);
