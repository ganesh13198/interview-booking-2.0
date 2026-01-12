import express from "express";
import auth from "../middleware/auth.js";
import Desk from "../models/Desk.js";

const router = express.Router();

/* ---------- GET ALL DESKS ---------- */
router.get("/", auth, async (req, res) => {
  const desks = await Desk.find({ active: true }).sort({ name: 1 });
  res.json(desks.map(d => d.name));
});

/* ---------- ADD DESK (ADMIN) ---------- */
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ msg: "Admin only" });

  let { name } = req.body;
  if (!name) return res.status(400).json({ msg: "Desk name required" });

  name = name.toUpperCase().trim();

  const existing = await Desk.findOne({ name });

  // 🟢 Desk exists but inactive → reactivate
  if (existing && !existing.active) {
    existing.active = true;
    await existing.save();
    return res.status(200).json(existing);
  }

  // 🔴 Desk already active
  if (existing && existing.active) {
    return res.status(409).json({ msg: "Desk already exists" });
  }

  // 🆕 New desk
  const desk = await Desk.create({ name });
  res.status(201).json(desk);
});


/* ---------- REMOVE DESK (ADMIN) ---------- */
router.delete("/:name", auth, async (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ msg: "Admin only" });

  await Desk.findOneAndUpdate(
    { name: req.params.name.toUpperCase() },
    { active: false }
  );

  res.json({ msg: "Desk disabled" });
});

export default router;
