import mongoose from "mongoose";

const CompanySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },

    companyType: {
      type: String,
      enum: ["WITH_PF", "WITHOUT_PF", "INTERNSHIP"],
      required: true,
      index: true
    },

    website: {
      type: String,
      set: v => {
        if (!v) return v;
        if (/^https?:\/\//i.test(v)) return v;
        return `https://${v}`;
      }
    },

    location: String,
    estd: Number,

    maxStudents: { type: Number, default: 3 },
    selectedCount: { type: Number, default: 0 },

    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("Company", CompanySchema);
