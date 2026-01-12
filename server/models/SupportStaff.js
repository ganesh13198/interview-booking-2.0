import mongoose from "mongoose";

const SupportStaffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  active: {
    type: Boolean,
    default: true,
  },
});

/* Case-insensitive uniqueness */
SupportStaffSchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } }
);

export default mongoose.model("SupportStaff", SupportStaffSchema);

