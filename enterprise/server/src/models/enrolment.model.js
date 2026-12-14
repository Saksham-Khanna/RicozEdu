import mongoose from "mongoose";

const EnrolmentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    status: { type: String, required: true, default: "enrolled" }, // enrolled | completed | dropped
    enrolledAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false }
);

EnrolmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });
EnrolmentSchema.index({ courseId: 1 });
EnrolmentSchema.index({ institutionId: 1 });

export const Enrolment = mongoose.model("Enrolment", EnrolmentSchema);
