import mongoose from "mongoose";

const AttendanceSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    status: { type: String, required: true }, // present | absent | late
    remarks: { type: String },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AttendanceSchema.index({ courseId: 1, studentId: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ studentId: 1, date: 1 });
AttendanceSchema.index({ institutionId: 1 });

export const Attendance = mongoose.model("Attendance", AttendanceSchema);
