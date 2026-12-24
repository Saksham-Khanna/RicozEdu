import mongoose from "mongoose";

const SubmissionSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true },
    assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    content: { type: String },
    fileUrl: { type: String },
    status: { type: String, required: true, default: "submitted" }, // submitted | late | graded
    marks: { type: Number },
    feedback: { type: String },
    submittedAt: { type: Date, required: true, default: Date.now },
    gradedAt: { type: Date },
  },
  { timestamps: false }
);

SubmissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });

export const Submission = mongoose.model("Submission", SubmissionSchema);
