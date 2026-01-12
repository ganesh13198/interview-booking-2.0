import './loadEnv.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import connectDB from './config/db.js';
import User from './models/User.js';

import authRoutes from './routes/auth.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import companyRoutes from "./routes/companies.js";
import documentRoutes from "./routes/documents.js";
import deskRoutes from "./routes/desks.js";
import supportStaffRoutes from "./routes/supportStaff.js";
import techRoutes from "./routes/technologies.js";


import http from "http";
import { Server } from "socket.io";
import { seedCompanies } from './seed/companies.js';

dotenv.config();
const app = express();

// ===============================
// FRONTEND ORIGIN HANDLING
// ===============================
const FRONTEND_ORIGINS = process.env.FRONTEND_ORIGINS
  ? process.env.FRONTEND_ORIGINS.split(",").map(o => o.trim())
  : ["http://localhost:5173"];

console.log("Allowed CORS Origins:", FRONTEND_ORIGINS);

const server = http.createServer(app);

// ===============================
// SOCKET.IO
// ===============================
export const io = new Server(server, {
  cors: {
    origin: FRONTEND_ORIGINS,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  }
});

// ===============================
// MIDDLEWARE
// ===============================
app.use(
  cors({
    origin: FRONTEND_ORIGINS,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    credentials: true,
  })
);

// JSON Body parser
app.use(express.json());

// ===============================
// ROUTES
// ===============================
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use("/api/desks", deskRoutes);
app.use("/api/support-staff", supportStaffRoutes);
app.use("/api/technologies", techRoutes);



app.use("/api/companies", companyRoutes);
app.use("/api/documents", documentRoutes);

// ===============================
// SOCKET.IO Connections
// ===============================
io.on("connection", (socket) => {

  socket.on("disconnect", () => {
  });
});



// Socket emit helpers - TARGET SPECIFIC USER
export function notifyStudentApproved(studentId) {
  io.to(`user:${studentId}`).emit("student-approved", { studentId });
}

export function notifyStudentDisabled(studentId) {
  io.to(`user:${studentId}`).emit("student-disabled", { studentId });
}

export function notifyStudentEnabled(studentId) {
  io.to(`user:${studentId}`).emit("student-enabled", { studentId });
}

export function notifyStudentRemoved(studentId) {
  io.to(`user:${studentId}`).emit("student-removed", { studentId });
}

export function notifyDocumentsUpdated(payload = {}) {
  io.emit("documents-updated", payload);
}

// Socket connection - JOIN USER ROOM
io.on("connection", (socket) => {
  
  // When a user connects, they join their personal room
  socket.on("join-user-room", (userId) => {
    if (userId) {
      socket.join(`user:${userId}`);
    }
  });

  socket.on("disconnect", () => {
  });
});



// ===============================
// START SERVER
// ===============================
const PORT = process.env.PORT || 8080;

async function seedAdmin() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) return;

    let existing = await User.findOne({ email: adminEmail });

    if (!existing) {
      const hashed = await bcrypt.hash(adminPassword, 10);

      await User.collection.insertOne({
        name: "Admin",
        email: adminEmail,
        phone: "-",
        course: "-",
        role: "admin",
        password: hashed,
        status: "approved",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log("Admin created successfully");
    }
  } catch (err) {
    console.error("Admin seed error", err);
  }
}

async function start() {
  await connectDB(process.env.MONGO_URI);

  // 🔥 CLEAN ABANDONED OTP USERS
  await cleanupExpiredOtpUsers();

  await seedCompanies();
  await seedAdmin();

  server.listen(PORT, () =>
    console.log(`Server running on port ${PORT}`)
  );
}

// 🧹 Cleanup expired OTP users
async function cleanupExpiredOtpUsers() {
  try {
    const result = await User.deleteMany({
      emailVerified: false,
      otpExpires: { $lt: new Date() }
    });

    if (result.deletedCount > 0) {
      console.log(`🧹 Removed ${result.deletedCount} expired OTP users`);
    }
  } catch (err) {
    console.error("OTP cleanup error:", err);
  }
}


start();
