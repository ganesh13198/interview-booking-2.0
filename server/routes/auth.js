// server/routes/auth.js
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Technology from '../models/Technology.js';
import auth from '../middleware/auth.js';
import { sendOTPEmail, sendResetPasswordEmail } from '../utils/mailer.js';
import { io } from '../server.js';

const router = express.Router();

function generateOTP() {
  // 6-digit numeric OTP
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function now() {
  return new Date();
}

function withinSeconds(dateA, secs) {
  return (now() - new Date(dateA)) / 1000 < secs;
}

// SIGNUP ROUTE
router.post('/signup', async (req, res) => {
  const { name, email, phone, course, password } = req.body;

  // ❌ Block admin creation from signup
  if (email === process.env.ADMIN_EMAIL) {
    return res.status(403).json({ msg: "Admin cannot be created from signup." });
  }

  // ----------------------------
  // ✅ SIGNUP VALIDATION RULES
  // ----------------------------
  const nameRegex = /^[A-Z][a-z]+(?: [A-Z][a-z]+)*$/;
  const phoneRegex = /^[0-9]{10}$/;

  if (!nameRegex.test(name)) {
    return res.status(400).json({ msg: "Full name can contain only letters" });
  }

  if (!phoneRegex.test(phone)) {
    return res.status(400).json({ msg: "Phone must be 10 digits" });
  }

  // ✅ CHECK COURSE AGAINST TECHNOLOGY MODEL
  const validTechnology = await Technology.findOne({ 
    name: course,
    isActive: true 
  });
  
  if (!validTechnology) {
    return res.status(400).json({ msg: "Invalid course selected" });
  }

  // Email validation
  const emailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ msg: "Only Gmail accounts are allowed." });
  }

  // ✅ CHECK FOR REMOVED USER FIRST (ALLOW RE-SIGNUP)
  const removedUser = await User.findOne({
    email: email.toLowerCase(),
    status: "removed"
  });

  if (removedUser) {
    // Delete the removed user to allow fresh signup
    await User.findByIdAndDelete(removedUser._id);
    console.log(`Removed previous account for ${email} to allow re-signup`);
  }

  // Check for existing ACTIVE users (pending, approved, disabled)
  const activeUser = await User.findOne({
    email: email.toLowerCase(),
    status: { $in: ["pending", "approved", "disabled"] }
  });

  if (activeUser) {
    return res.status(400).json({ msg: "Email already exists" });
  }

  // 🔥 DELETE OLD TEMP RECORDS (important)
  await User.deleteMany({
    email: email.toLowerCase(),
    emailVerified: false
  });

  // Hash password and save user
  const hashed = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    course,
    password: hashed,
    role: "student",
    emailVerified: false,
    status: "pending",
    isTemp: true
  });

  // Generate OTP
  const otp = generateOTP();
  user.otp = otp;
  user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
  await user.save();

  await sendOTPEmail(email, user.name, otp);

  res.json({
    userId: user._id,
    email: user.email,
    msg: "OTP sent to email"
  });
});

// LOGIN ROUTE
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    return res.status(400).json({ msg: "Email not found" });
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    return res.status(400).json({ msg: "Incorrect password" });
  }

  // ✅ CHECK FOR DISABLED STATUS
  if (user.status === "disabled") {
    return res.status(403).json({
      msg: "Your account has been disabled. Please contact admin."
    });
  }

  // ✅ CHECK FOR REMOVED STATUS
  if (user.status === "removed") {
    return res.status(403).json({
      msg: "Account has been deactivated. Please contact admin."
    });
  }

  // STUDENT MUST VERIFY EMAIL
  if (user.role === "student" && !user.emailVerified) {
    return res.status(403).json({
      msg: "Please verify your email using OTP before logging in."
    });
  }

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
  res.json({ token, user });
});

// Check email availability
router.post("/check-email", async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ msg: "Email required" });
    }

    // Check if removed user exists
    const removedUser = await User.findOne({
      email: email.toLowerCase(),
      status: "removed"
    });

    if (removedUser) {
      return res.json({ 
        available: true,
        removed: true,
        message: "This email was previously removed. You can sign up again." 
      });
    }

    // Check for active users
    const existingUser = await User.findOne({
      email: email.toLowerCase(),
      status: { $in: ["pending", "approved", "disabled"] }
    });

    if (existingUser) {
      return res.status(400).json({ 
        available: false,
        msg: "Email already exists" 
      });
    }

    return res.json({ 
      available: true,
      removed: false 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// RESEND OTP (rate-limited)
router.post('/resend-otp', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ msg: 'userId required' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    if (user.emailVerified) return res.status(400).json({ msg: 'Email already verified' });

    // RATE LIMIT LOGIC:
    // 1. No resend if last request < 60 seconds
    const lastRequest = user.otpRequests[user.otpRequests.length - 1];
    if (lastRequest && withinSeconds(lastRequest, 60)) {
      return res.status(429).json({ msg: 'Please wait 60 seconds before requesting a new code.' });
    }

    // 2. Max 5 sends per rolling 24 hours
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentCount = user.otpRequests.filter(d => new Date(d) > dayAgo).length;
    if (recentCount >= 5) {
      return res.status(429).json({ msg: 'OTP send limit reached for 24 hours. Try later.' });
    }

    // create new OTP
    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
    user.otpRequests.push(new Date());
    // trim otpRequests to last 50 entries (safety)
    if (user.otpRequests.length > 50) user.otpRequests = user.otpRequests.slice(-50);

    await user.save();

    try {
      await sendOTPEmail(user.email, user.name, otp);
    } catch (mailErr) {
      console.error('MAIL ERROR:', mailErr);
      // still return success but warn
      return res.json({ msg: 'OTP generated but failed to send email (server error).' });
    }

    res.json({ msg: 'OTP resent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// VERIFY OTP (AUTO LOGIN AFTER SUCCESS)
router.post('/verify-otp', async (req, res) => {
  try {
    const { userId, otp } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (!user.otpExpires || new Date() > user.otpExpires) {
      return res.status(400).json({ msg: "OTP expired" });
    }

    if (otp !== user.otp)
      return res.status(400).json({ msg: 'Invalid OTP' });

    // Final update
    user.emailVerified = true;
    user.isTemp = false;
    user.otp = null;
    user.otpExpires = null;
    user.status = "pending";

    await user.save();

    // ⭐🔥 BROADCAST TO ADMIN DASHBOARD
    io.emit("student-verified", {
      studentId: user._id,
      name: user.name,
      employee_id: user.employee_id,
      course: user.course,
    });

    return res.json({
      msg: "Email verified. Waiting for admin approval."
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET /me (unchanged)
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user)
    return res.status(400).json({ msg: "Email not found" });

  // Generate OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  user.otp = otp;
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry
  await user.save();

  await sendResetPasswordEmail(email, otp);

  res.json({ msg: "Password reset OTP sent to email", userId: user._id });
});

router.post("/reset-password", async (req, res) => {
  const { userId, otp, newPassword } = req.body;

  const user = await User.findById(userId);
  if (!user) return res.status(400).json({ msg: "User not found" });

  if (!user.otp || !user.otpExpires)
    return res.status(400).json({ msg: "No reset request found" });

  if (new Date() > user.otpExpires)
    return res.status(400).json({ msg: "OTP expired" });

  if (otp !== user.otp)
    return res.status(400).json({ msg: "Invalid OTP" });

  // Update password
  user.password = await bcrypt.hash(newPassword, 10);
  user.otp = null;
  user.otpExpires = null;
  await user.save();

  res.json({ msg: "Password reset successfully" });
});

export default router;