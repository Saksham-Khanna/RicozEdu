import mongoose from "mongoose";

const ResultSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    examId: { type: mongoose.Schema.Types.ObjectId, ref: "Examination", required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true, index: true },
    marks: { type: Number, required: true },
    grade: { type: String, required: true },
    remarks: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ResultSchema.index({ examId: 1, studentId: 1 }, { unique: true });
ResultSchema.index({ studentId: 1 });

export const Result = mongoose.model("Result", ResultSchema);
