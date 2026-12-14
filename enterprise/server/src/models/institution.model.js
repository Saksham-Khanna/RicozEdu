import mongoose from "mongoose";

const InstitutionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true, default: "college" }, // school | college | university | institute
    email: { type: String },
    phone: { type: String },
    address: { type: String },
    city: { type: String },
    country: { type: String },
    website: { type: String },
    status: { type: String, required: true, default: "active" }, // active | suspended | pending
    plan: { type: String, required: true, default: "trial" }, // trial | standard | premium
    billingCycle: { type: String, required: true, default: "monthly" }, // monthly | yearly
    subscriptionEnds: { type: Date },
    attendanceThreshold: { type: Number, required: true, default: 75 },
    passPercentage: { type: Number, required: true, default: 40 },
    gradingScheme: { type: String, required: true, default: "letter" },
    enabledModules: {
      attendance: { type: Boolean, default: true },
      exams: { type: Boolean, default: true },
      assignments: { type: Boolean, default: true },
      materials: { type: Boolean, default: true },
      reports: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export const Institution = mongoose.model("Institution", InstitutionSchema);
