import express from "express";
import auth from "../middleware/auth.js";
import SupportStaff from "../models/SupportStaff.js";

const router = express.Router();

/* ---------- GET ALL ACTIVE SUPPORT STAFF ---------- */
router.get("/", auth, async (req, res) => {
  const list = await SupportStaff.find({ active: true }).sort({ name: 1 });
  res.json(list.map(s => s.name));
});

/* ---------- ADD SUPPORT (ADMIN) ---------- */
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ msg: "Admin only" });

  let { name } = req.body;
  if (!name) return res.status(400).json({ msg: "Name required" });

  name = name.trim();

  const existing = await SupportStaff.findOne({ name });

  // 🟢 Exists but inactive → reactivate
  if (existing && !existing.active) {
    existing.active = true;
    existing.name = name; // keep user casing
    await existing.save();
    return res.status(200).json(existing);
  }

  // 🔴 Exists and active → block
  if (existing && existing.active) {
    return res.status(409).json({ msg: "Support staff already exists" });
  }

  // 🆕 Create new
  const staff = await SupportStaff.create({ name });
  res.status(201).json(staff);
});


/* ---------- DISABLE SUPPORT ---------- */
router.delete("/:name", auth, async (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ msg: "Admin only" });

  await SupportStaff.findOneAndUpdate(
    { name: req.params.name },
    { active: false }
  );

  res.json({ msg: "Support disabled" });
});

export default router;
