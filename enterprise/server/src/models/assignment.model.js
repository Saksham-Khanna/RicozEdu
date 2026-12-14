import mongoose from "mongoose";

const AssignmentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    resourceUrl: { type: String },
    dueDate: { type: String, required: true },
    maxMarks: { type: Number, required: true, default: 100 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AssignmentSchema.index({ courseId: 1 });

export const Assignment = mongoose.model("Assignment", AssignmentSchema);
