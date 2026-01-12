import express from "express";
import auth from "../middleware/auth.js";
import Technology from "../models/Technology.js";

const router = express.Router();

/* ---------- GET ALL (PUBLIC) ---------- */
router.get("/", async (req, res) => {
  const techs = await Technology.find({ isActive: true }).sort({ name: 1 });
  res.json(techs);
});

/* ---------- ADMIN ADD ---------- */
router.post("/", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  let { name } = req.body;
  if (!name) return res.status(400).json({ msg: "Technology name required" });

  name = name.trim();

  const existing = await Technology.findOne({ name }).collation({
    locale: "en",
    strength: 2
  });

  // Exists but inactive → reactivate
  if (existing && !existing.isActive) {
    existing.isActive = true;
    existing.name = name;
    await existing.save();
    return res.status(200).json(existing);
  }

  // Exists and active → block
  if (existing && existing.isActive) {
    return res.status(409).json({ msg: "Technology already exists" });
  }

  // New
  const tech = await Technology.create({ name });
  res.status(201).json(tech);
});


/* ---------- ADMIN DELETE ---------- */
router.delete("/:id", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  await Technology.findByIdAndUpdate(
    req.params.id,
    { isActive: false }
  );
  res.sendStatus(204);
});

export default router;
