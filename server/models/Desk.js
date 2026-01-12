import mongoose from "mongoose";

const DeskSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true, // A, B, C must be unique
    uppercase: true,
    trim: true,
  },
  active: {
    type: Boolean,
    default: true,
  },
});

export default mongoose.model("Desk", DeskSchema);
