import express from "express";
import auth from "../middleware/auth.js";
import Document from "../models/Document.js";
import Company from "../models/Company.js";
import { notifyDocumentsUpdated, notifyStudentApproved } from "../server.js";

const router = express.Router();

/* ================= VALIDATION HELPERS ================= */

function validateInitial(formData = {}) {
  const errors = {};

  const requiredFields = [
    "Full Name (As Per Aadhaar)",
    "Father Name",
    "Mother Name",
    "PAN Number",
    "UAN Number",
    "Joining CTC",
    "Joining Designation",
    "Current CTC",
    "Current Designation",
    "Highest Education Qualification",
    "Year of Pass",
    "Technology (Course Name)",
    "Bank Name",
    "Bank Account Number",
    "Bank Branch",
    "Bank IFSC Code",
    "Permanent Address (As Per Aadhaar)",
  ];

  requiredFields.forEach(field => {
    if (!formData[field]) {
      errors[field] = `${field} is required`;
    }
  });

  if (formData["PAN Number"] && !/^[A-Z0-9]{10}$/.test(formData["PAN Number"])) {
    errors["PAN Number"] = "PAN must be 10 uppercase letters/numbers";
  }

  if (formData["UAN Number"] && !/^\d{12}$/.test(formData["UAN Number"])) {
    errors["UAN Number"] = "UAN must be exactly 12 digits";
  }

  if (formData["Year of Pass"] && !/^\d{4}$/.test(formData["Year of Pass"])) {
    errors["Year of Pass"] = "Year of Pass must be 4 digits";
  }

  if (
    formData["Bank Account Number"] &&
    !/^\d+$/.test(formData["Bank Account Number"])
  ) {
    errors["Bank Account Number"] = "Account number must be digits only";
  }

  return errors;
}

/* ================= STUDENT ================= */

/* ---------- GET MY DOCUMENT ---------- */
router.get("/me", auth, async (req, res) => {
  try {
    const doc = await Document.findOne({
      student: req.user._id,
      status: {
        $in: ["ACTIVE", "COMPLETED", "RESET_REQUESTED", "RESET"]
      },
    })
      .sort({ createdAt: -1 })
      .populate("company", "name");

    res.json(doc);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});



/* ---------- SUBMIT INITIAL DOCUMENTS ---------- */
router.post("/", auth, async (req, res) => {
  const { formData, companyId } = req.body;


  const errors = validateInitial(formData);
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  // ✅ MUST already exist (created by /companies/select)
  let exists = await Document.findOne({
    student: req.user._id,
    status: "ACTIVE",
  });

  if (!exists) {
    // 🔥 create document here (first time only)
    exists = await Document.create({
      student: req.user._id,
      company: req.body.companyId,
      status: "ACTIVE",
    });

    // 🔒 lock company slot here
    const company = await Company.findById(companyId)
    company.selectedCount += 1;
    await company.save();
  }

  // 🔴 BLOCK if admin reset already done
  if (exists.status === "RESET") {
    return res.status(400).json({
      msg: "Please select a company again before submitting documents",
    });
  }

  // 🔴 ADD THIS BLOCK (HERE)
  if (exists.status === "RESET_REQUESTED") {
    return res.status(400).json({
      msg: "Reset requested. Initial submission locked.",
    });
  }

  // ✅ UPDATE ONLY — DO NOT CREATE
  exists.formData = formData;
  exists.initialAppliedAt = new Date();
  exists.cancelledStage = undefined;
  exists.cancelledAt = undefined;
  await exists.save();

  notifyDocumentsUpdated({ type: "initial-submitted" });
  res.status(200).json(exists);
});


/* ---------- SUBMIT FINAL DOCUMENTS ---------- */
router.put("/final", auth, async (req, res) => {
  const { finalFormData } = req.body;

  // ✅ ALWAYS pick ACTIVE document
  const doc = await Document.findOne({
    student: req.user._id,
    status: "ACTIVE",
  });

  if (!doc) {
    return res.status(404).json({
      msg: "No active document found. Please select a company again.",
    });
  }

  if (doc.status === "RESET_REQUESTED") {
    return res.status(400).json({
      msg: "Final documents blocked. Reset request pending admin approval.",
    });
  }

  if (!doc.initialApproved) {
    return res.status(400).json({
      msg: "Initial documents not approved",
    });
  }

  if (Object.keys(doc.finalFormData || {}).length > 0) {
    return res.status(400).json({
      msg: "Final documents already submitted",
    });
  }

  doc.finalFormData = finalFormData;
  doc.finalAppliedAt = new Date();
  doc.cancelledStage = undefined;
  doc.cancelledAt = undefined;
  await doc.save();

  notifyDocumentsUpdated({ type: "final-submitted" });

  res.json({ msg: "Final documents submitted successfully" });
});



/* ================= ADMIN ================= */

/* ---------- GET ALL DOCUMENTS ---------- */
router.get("/admin", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ msg: "Admin only" });
  }

  const docs = await Document.find()
    .populate("student", "name email")
    .populate("company", "name");

  res.json(docs);
});

/* ---------- APPROVE DOCUMENTS ---------- */
router.put("/:id/approve", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ msg: "Admin only" });
  }

  const { type } = req.body;

  const doc = await Document.findById(req.params.id).populate("company");
  if (!doc) return res.status(404).json({ msg: "Not found" });

  /* ---------- INITIAL APPROVAL ---------- */
  if (type === "initial" && !doc.initialApproved) {
    doc.initialApproved = true;
    doc.initialApprovedAt = new Date();
    notifyStudentApproved(doc.student.toString());
  }

  /* ---------- FINAL APPROVAL (DECREMENT SLOT) ---------- */
  if (type === "final" && !doc.finalApproved) {
    doc.finalApproved = true;
    doc.finalApprovedAt = new Date();

    doc.status = "COMPLETED";

    if (doc.company && doc.company.selectedCount > 0) {
      doc.company.selectedCount -= 1;
      await doc.company.save();
    }

    notifyStudentApproved(doc.student.toString());
  }

  await doc.save();
  notifyDocumentsUpdated({ type: "final-approved" });

  res.json(doc);
});

/* ---------- ADMIN EDIT INITIAL ---------- */
router.put("/:id/initial/edit", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  const doc = await Document.findById(req.params.id);
  if (!doc) return res.sendStatus(404);

  if (doc.initialApproved) {
    return res.status(400).json({ msg: "Initial already approved" });
  }

  doc.formData = req.body.formData;
  await doc.save();

  notifyDocumentsUpdated({ type: "admin-edit-initial" });
  res.json(doc);
});

/* ---------- ADMIN EDIT FINAL ---------- */
router.put("/:id/final/edit", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  const doc = await Document.findById(req.params.id);
  if (!doc) return res.sendStatus(404);

  if (doc.finalApproved) {
    return res.status(400).json({ msg: "Final already approved" });
  }

  doc.finalFormData = req.body.finalFormData;
  await doc.save();

  notifyDocumentsUpdated({ type: "admin-edit-final" });
  res.json(doc);
});


// ---------- ADMIN RESET STUDENT COMPANY ----------
router.delete("/:id/reset", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const doc = await Document.findById(req.params.id).populate("company");
    if (!doc) {
      return res.status(404).json({ msg: "Document not found" });
    }

    if (doc.status !== "RESET_REQUESTED") {
      return res.status(400).json({
        msg: "Reset must be requested by student first",
      });
    }


    // 🔓 RELEASE COMPANY SLOT
    if (doc.company && doc.company.selectedCount > 0) {
      doc.company.selectedCount -= 1;
      await doc.company.save();
    }

    // 📦 ARCHIVE OLD DOCUMENT (DO NOT MODIFY DATA)
    doc.status = "RESET";
    doc.resetReasonType = req.body.reasonType || "DOCUMENT_ERROR";
    doc.resetNote = req.body.reason || "Documentation issue";
    doc.resetAt = new Date();

    await doc.save();

    notifyDocumentsUpdated({
      type: "student-reset",
      studentId: doc.student.toString(),
    });

    res.json({ msg: "Student unlocked, history preserved" });
  } catch (err) {
    console.error("RESET ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET SINGLE DOCUMENT (ADMIN)
router.get("/admin/:id", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ msg: "Admin only" });
  }

  const doc = await Document.findById(req.params.id)
    .populate("student", "name email")
    .populate("company", "name");

  if (!doc) return res.status(404).json({ msg: "Not found" });

  res.json(doc);
});

// ---------- ADMIN REJECT RESET ----------
router.post("/:id/reject-reset", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  const { reason } = req.body; // ✅ admin reason

  const doc = await Document.findById(req.params.id);
  if (!doc || doc.status !== "RESET_REQUESTED") {
    return res.status(400).json({ msg: "No reset request" });
  }

  // 🔄 Restore document
  doc.status = "ACTIVE";

  // ✅ STORE ADMIN REJECTION REASON
  doc.resetRejectedReason = reason || "Reset request rejected by admin";
  doc.resetRejectedAt = new Date();

  // Clear request fields
  doc.resetReasonType = undefined;
  doc.resetNote = undefined;

  await doc.save();

  // 🔔 NOTIFY STUDENT (socket)
  notifyDocumentsUpdated({
    type: "reset-rejected",
    studentId: doc.student.toString(),
    reason: doc.resetRejectedReason,
  });

  res.json({ msg: "Reset rejected" });
});

router.post("/:id/mark-reset-rejected-read", auth, async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.sendStatus(404);

  doc.resetRejectedReadAt = new Date();
  await doc.save();

  res.json({ msg: "Read receipt saved" });
});


router.delete("/:id/cancel-initial", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.sendStatus(403);
    }

    const doc = await Document.findById(req.params.id).populate("company");
    if (!doc) {
      return res.sendStatus(404);
    }

    // 🔓 RELEASE COMPANY SLOT
    if (doc.company && doc.company.selectedCount > 0) {
      doc.company.selectedCount -= 1;
      await doc.company.save();
    }

    // 🔥 DELETE DOCUMENT COMPLETELY
    await Document.deleteOne({ _id: doc._id });

    // 🔔 Notify frontend
    notifyDocumentsUpdated({
      type: "initial-cancelled",
      studentId: doc.student.toString(),
    });

    return res.json({
      msg: "Initial documents cancelled. Student reset to fresh state.",
    });
  } catch (err) {
    console.error("CANCEL INITIAL ERROR:", err);
    return res.status(500).json({ msg: "Server error" });
  }
});


router.delete("/:id/cancel-final", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.sendStatus(403);

  const doc = await Document.findById(req.params.id);
  if (!doc) return res.sendStatus(404);

  // ❌ Remove ONLY final data
  doc.finalFormData = {};
  doc.finalAppliedAt = null;
  doc.finalApproved = false;
  doc.finalApprovedAt = null;

  // 🔔 CANCEL INFO
  doc.cancelledStage = "FINAL";
  doc.cancelledAt = new Date();

  await doc.save();
  notifyDocumentsUpdated({
    type: "final-cancelled",
    studentId: doc.student.toString(),
  });

  res.json({ msg: "Final documents cancelled. Student can resubmit." });
});



/* =====================================================
   GET STUDENT DOCUMENT HISTORY (ACTIVE + RESET + COMPLETED)
   - Used by frontend to block previously used companies
===================================================== */
router.get("/history", auth, async (req, res) => {
  try {
    const docs = await Document.find({
      student: req.user._id,
    })
      .populate("company", "name")
      .sort({ createdAt: -1 })

    res.json(docs);
  } catch (err) {
    console.error("GET /documents/history error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});


// ---------- STUDENT REQUEST RESET ----------
router.post("/:id/request-reset", auth, async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);

    if (!doc) {
      return res.status(404).json({ msg: "Document not found" });
    }

    // 🔒 ADD THIS BLOCK (HERE)
    if (!doc.formData || Object.keys(doc.formData).length === 0) {
      return res.status(400).json({
        msg: "Initial documents not submitted yet",
      });
    }

    if (!doc.initialApproved) {
      return res.status(400).json({
        msg: "Initial documents not approved yet",
      });
    }

    if (doc.status !== "ACTIVE" && doc.status !== "COMPLETED") {
      return res.status(400).json({
        msg: "Reset already requested or document closed",
      });
    }

    doc.status = "RESET_REQUESTED";
    doc.resetReasonType = req.body.reasonType || "DOCUMENT_ERROR";
    doc.resetNote = req.body.reason || "Student requested reset";
    doc.status = "RESET_REQUESTED";

    await doc.save();

    notifyDocumentsUpdated({
      type: "reset-requested",
      studentId: doc.student.toString(),
    });

    res.json({ msg: "Reset request sent to admin" });
  } catch (err) {
    console.error("REQUEST RESET ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
});



export default router;
