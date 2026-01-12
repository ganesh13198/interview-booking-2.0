// server/routes/admin.js
import express from 'express';
import auth from '../middleware/auth.js';
import role from '../middleware/role.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import {
  notifyStudentApproved,
  notifyStudentDisabled,
  notifyStudentEnabled,
  notifyStudentRemoved
} from "../server.js";


const router = express.Router();

// admin: list students
router.get("/students", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ msg: "Admin only" });
  }

  const users = await User.find({
    role: "student",
    emailVerified: true,
    isTemp: false,
    status: { $ne: "removed" } // Exclude removed students
  }).select("-password -otp -otpExpires -otpRequests");

  res.json(users);
});

// Admin: Approve student
router.put("/students/:id/approve", auth, role("admin"), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ msg: "User not found" });

  if (user.status === "approved") {
    return res.status(400).json({ msg: "Already approved" });
  }

  // Generate employee ID only when approving
  const lastUser = await User.findOne({
    role: "student",
    status: "approved",
    employee_id: { $regex: /^AIPL-/ }
  }).sort({ employee_id: -1 });

  let nextNumber = 1102;
  if (lastUser) {
    nextNumber = parseInt(lastUser.employee_id.split("-")[1]) + 1;
  }

  user.employee_id = `AIPL-${nextNumber}`;
  user.status = "approved";
  user.enabledAt = new Date(); // Track when enabled

  await user.save();

  notifyStudentApproved(user._id.toString());

  res.json({ msg: "Student approved", user });
});


// Admin: Disable student (soft disable)
router.put("/students/:id/disable", auth, role("admin"), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ msg: "User not found" });

  if (user.status === "disabled") {
    return res.status(400).json({ msg: "Already disabled" });
  }

  user.status = "disabled";
  user.disabledAt = new Date();
  user.disabledReason = req.body.reason || "Admin disabled";

  await user.save();
  notifyStudentDisabled(user._id.toString());

  res.json({ msg: "Student disabled", user });
});

// Admin: Enable student
router.put("/students/:id/enable", auth, role("admin"), async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ msg: "User not found" });

  if (user.status !== "disabled") {
    return res.status(400).json({ msg: "Student is not disabled" });
  }

  user.status = "approved";
  user.enabledAt = new Date();

  await user.save();
  notifyStudentEnabled(user._id.toString());

  res.json({ msg: "Student enabled", user });
});

// Get disabled students
router.get("/students/disabled", auth, role("admin"), async (req, res) => {
  const users = await User.find({
    role: "student",
    status: "disabled"
  }).select("-password -otp -otpExpires -otpRequests");

  res.json(users);
});


// admin: remove student (HARD DELETE for pending, SOFT DELETE for approved)
router.delete('/students/:id', auth, role('admin'), async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student) return res.status(404).json({ msg: 'Student not found' });


    if (student.status === "pending") {
      await Booking.deleteMany({ student: student._id });
      await User.findByIdAndDelete(student._id);

      
      notifyStudentRemoved(student._id.toString());

      res.json({ msg: 'Student permanently removed' });

    } else if (student.status === "approved") {
      // SOFT DELETE for approved students (disable instead)
      student.status = "disabled";
      student.disabledAt = new Date();
      student.disabledReason = "Admin disabled";
      await student.save();

      notifyStudentDisabled(student._id.toString());
      res.json({ msg: 'Student disabled (data preserved)' });

    } else {
      return res.status(400).json({ msg: 'Cannot remove student with current status' });
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// admin: view all bookings (optional)
router.get('/bookings', auth, role('admin'), async (req, res) => {
  const list = await Booking.find().populate('student', 'name email phone course status').sort({ slotStart: 1 }).lean();
  res.json(list);
});

export default router;
