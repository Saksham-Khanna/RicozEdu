import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: "AcademicSession" },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", index: true },
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String },
    // Common Core flexible academic structure fields
    className: { type: String }, // e.g. "Grade 10" (Schools)
    section: { type: String },   // e.g. "Section A" (Schools)
    batch: { type: String },     // e.g. "Batch 2026" (Colleges / Institutes)
    program: { type: String },   // e.g. "B.Sc Computer Science" (Universities / Colleges)
    semester: { type: String },  // e.g. "Semester 3" (Universities / Colleges)
    credits: { type: Number, required: true, default: 3 },
    capacity: { type: Number, required: true, default: 60 },
    scheduleDays: { type: String }, // e.g. "Mon,Wed,Fri"
    startTime: { type: String },
    endTime: { type: String },
    room: { type: String },
    status: { type: String, required: true, default: "active" }, // draft | active | archived
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

CourseSchema.index({ institutionId: 1, code: 1 }, { unique: true });

export const Course = mongoose.model("Course", CourseSchema);
