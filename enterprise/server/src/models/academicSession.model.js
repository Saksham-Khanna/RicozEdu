import mongoose from "mongoose";

const AcademicSessionSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    name: { type: String, required: true },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true }, // YYYY-MM-DD
    isCurrent: { type: Boolean, required: true, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AcademicSessionSchema.index({ institutionId: 1 });

export const AcademicSession = mongoose.model("AcademicSession", AcademicSessionSchema);
