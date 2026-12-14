import mongoose from "mongoose";

const ExaminationSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, required: true, default: "midterm" }, // quiz | midterm | final | practical
    examDate: { type: String, required: true },
    totalMarks: { type: Number, required: true, default: 100 },
    description: { type: String },
    status: { type: String, required: true, default: "scheduled" }, // scheduled | graded | published
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ExaminationSchema.index({ courseId: 1 });

export const Examination = mongoose.model("Examination", ExaminationSchema);
