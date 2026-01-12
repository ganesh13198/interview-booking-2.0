// server/models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@gmail\.com$/,
        "Only valid Gmail addresses are allowed",
      ],
    },

    phone: {
      type: String,
      required: true,
      match: [/^[0-9]{10}$/, "Phone number must be 10 digits"],
    },

    // ⭐ Reference Technology model instead of hardcoded enum
    course: {
      type: String,
      required: true,
    },

    password: { type: String, required: true },

    employee_id: {
      type: String,
      unique: true,
      sparse: true,
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "disabled", "removed"],
      default: "pending",
    },

    disabledAt: Date,
    disabledReason: String,
    enabledAt: Date,
    
    isActive: { type: Boolean, default: true },

    emailVerified: {
      type: Boolean,
      default: false
    },

    otp: String,
    otpExpires: Date,
    otpRequests: { type: [Date], default: [] },

    isTemp: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);