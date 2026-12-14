import mongoose from "mongoose";

const ActivityLogSchema = new mongoose.Schema(
  {
    institutionId: { type: mongoose.Schema.Types.ObjectId, ref: "Institution", index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    action: { type: String, required: true },
    entity: { type: String },
    details: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivityLogSchema.index({ institutionId: 1, createdAt: -1 });

export const ActivityLog = mongoose.model("ActivityLog", ActivityLogSchema);
