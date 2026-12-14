import mongoose from "mongoose";

const DepartmentSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    headName: { type: String },
    description: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

DepartmentSchema.index({ institutionId: 1, code: 1 }, { unique: true });

export const Department = mongoose.model("Department", DepartmentSchema);
