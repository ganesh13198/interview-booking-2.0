import mongoose from "mongoose";

const CompanySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },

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

CompanySchema.index({ isActive: 1 });

export default mongoose.model("Company", CompanySchema);
