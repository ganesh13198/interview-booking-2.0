import mongoose from "mongoose";

const BookingSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  slotStart: { type: Date, required: true },
  slotEnd: { type: Date, required: true },

  company: {
    type: String,
    required: true,
    maxlength: 25,
  },

  round: {
    type: String,
    required: true,
    maxlength: 25,
  },

  technology: {
    type: String,
    required: true,
    maxlength: 50,
  },

  // ✅ desk is now validated at API level (DB driven)
  desk: {
    type: String,
    required: true,
    trim: true,
  },

  supportBy: {
  type: String,
  required: true,
  maxlength: 50,
},


  approved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Booking", BookingSchema);
