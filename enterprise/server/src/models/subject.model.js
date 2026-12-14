import mongoose from "mongoose";

const SubjectSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String },
    description: { type: String },
    hours: { type: Number, required: true, default: 10 },
    orderNo: { type: Number, required: true, default: 1 },
    progress: { type: String, required: true, default: "pending" }, // pending | in_progress | completed
  },
  { timestamps: false }
);

export const Subject = mongoose.model("Subject", SubjectSchema);
