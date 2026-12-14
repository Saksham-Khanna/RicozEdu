import mongoose from "mongoose";

const MaterialSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", required: true, index: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true },
    kind: { type: String, required: true, default: "document" }, // document | video | link | reading
    url: { type: String, required: true },
    description: { type: String },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MaterialSchema.index({ courseId: 1 });

export const Material = mongoose.model("Material", MaterialSchema);
