import express from "express";
import auth from "../middleware/auth.js";
import Company from "../models/Company.js";
import Document from "../models/Document.js";
import { notifyDocumentsUpdated } from "../server.js";

const router = express.Router();

/* =========================================================
   GET ALL COMPANIES
   - Admin: sees ALL companies
   - Student: sees ONLY active companies with free slots
========================================================= */
router.get("/", auth, async (req, res) => {
  try {
    const { companyType } = req.query;
    const matchStage = {
      ...(req.user.role !== "admin"
        ? {
          isActive: true,
          $expr: { $lt: ["$selectedCount", "$maxStudents"] },
        }
        : {}),
      ...(companyType ? { companyType } : {})
    };

    const companies = await Company.aggregate([
      { $match: matchStage },

      {
        $lookup: {
          from: "documents",
          localField: "_id",
          foreignField: "company",
          as: "docs",
        },
      },

      {
        $addFields: {
          initialApprovedCount: {
            $size: {
              $filter: {
                input: "$docs",
                as: "d",
                cond: { $eq: ["$$d.initialApproved", true] },
              },
            },
          },
          finalApprovedCount: {
            $size: {
              $filter: {
                input: "$docs",
                as: "d",
                cond: { $eq: ["$$d.finalApproved", true] },
              },
            },
          },
        },
      },

      {
        $project: {
          docs: 0, // ❌ remove heavy array
        },
      },

      { $sort: { name: 1 } },
    ]);

    res.json(companies);
  } catch (err) {
    console.error("GET /companies error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* 
=========================================================
   COMPANY DETAILS (ADMIN ONLY)
========================================================= */
router.get("/:id/details", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ msg: "Company not found" });
    }

    const docs = await Document.find({ company: company._id })
      .populate("student", "name email")
      .select("student initialApproved finalApproved status createdAt resetAt");

    // ✅ CURRENT STUDENTS
    const currentStudents = docs.filter(d =>
      d.status === "ACTIVE" || d.status === "RESET_REQUESTED"
    );

    // ✅ PAST STUDENTS
    const pastStudents = docs.filter(d =>
      d.status === "RESET" || d.status === "COMPLETED"
    );

    res.json({
      company: {
        _id: company._id,
        name: company.name,
        location: company.location,
        selectedCount: company.selectedCount,
        maxStudents: company.maxStudents,
        isActive: company.isActive,
      },
      currentStudents: currentStudents.map(d => ({
        documentId: d._id,
        studentId: d.student._id,
        name: d.student.name,
        email: d.student.email,
        status: d.status,
        initialApproved: d.initialApproved,
        appliedAt: d.createdAt,
      })),

      pastStudents: pastStudents.map(d => ({
        documentId: d._id,
        studentId: d.student._id,
        name: d.student.name,
        email: d.student.email,
        status: d.status,
        appliedAt: d.resetAt || d.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /companies/:id/details error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* =========================================================
   STUDENT DETAILS (ADMIN ONLY)
========================================================= */
router.get("/student/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const docs = await Document.find({ student: req.params.id })
      .populate("company", "name")
      .sort({ createdAt: -1 });

    if (!docs) {
      return res.status(404).json({ msg: "Not found" });
    }

    res.json(docs);
  } catch (err) {
    console.error("GET /companies/student/:id error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* =========================================================
   GET MY COMPANY (STUDENT)
========================================================= */
router.get("/my", auth, async (req, res) => {
  try {
    const doc = await Document.findOne({ student: req.user._id }).populate(
      "company"
    );

    res.json(doc ? doc.company : null);
  } catch (err) {
    console.error("GET /companies/my error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* =========================================================
   SELECT COMPANY (STUDENT)
   - Only ONE ACTIVE document allowed
   - RESET company CANNOT be selected again
========================================================= */
router.post("/select", auth, async (req, res) => {
  try {
    const { companyId } = req.body;

    // 1️⃣ Get company ONCE
    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(404).json({ msg: "Company not found" });
    }

    // 2️⃣ Block selection if another ACTIVE / RESET_REQUESTED cycle exists
    const activeDoc = await Document.findOne({
      student: req.user._id,
      status: { $in: ["ACTIVE", "RESET_REQUESTED"] },
    });

    if (activeDoc) {
      // ACTIVE → block everything
      if (activeDoc.status === "ACTIVE") {
        return res.status(400).json({
          msg: "You already have an active document cycle",
        });
      }

      // RESET_REQUESTED → block everything
      if (activeDoc.status === "RESET_REQUESTED") {
        return res.status(400).json({
          msg: "Reset request is pending approval",
        });
      }
    }

    // 🔒 RESET RESTRICTION LOGIC (IMPROVED)
    const resetGate = await Document.findOne({
      student: req.user._id,
      status: "RESET",
    }).sort({ resetAt: -1 });

    if (resetGate) {
      // Check if student has used/started this reset yet
      const hasUsedReset = await Document.findOne({
        student: req.user._id,
        $or: [
          { status: "ACTIVE" },
          { status: "COMPLETED" }
        ],
        createdAt: { $gt: resetGate.resetAt } // Created AFTER the reset
      });

      // If reset NOT used yet AND trying to select different company type → BLOCK
      if (!hasUsedReset && 
          resetGate.resetTargetCompanyType !== company.companyType) {
        return res.status(400).json({
          msg: `You can only select ${resetGate.resetTargetCompanyType} companies right now`,
        });
      }
      // If reset WAS used (has ACTIVE or COMPLETED doc after reset) → ALLOW any type
      // (No restriction, continue with selection)
    }

    // 3️⃣ Block re-apply to SAME company if COMPLETED or has documents
    const existingDocument = await Document.findOne({
      student: req.user._id,
      company: companyId,
    });

    if (existingDocument) {
      const type = existingDocument.companyTypeSnapshot ||
        existingDocument.company?.companyType;

      // Check if document is COMPLETED
      const isCompleted = existingDocument.status === "COMPLETED" ||
        (type === "INTERNSHIP" && existingDocument.initialApproved) ||
        (type !== "INTERNSHIP" && existingDocument.finalApproved);

      // Check if document has any data (initial or final)
      const hasDocumentData =
        Object.keys(existingDocument.formData || {}).length > 0 ||
        Object.keys(existingDocument.finalFormData || {}).length > 0;

      // Block if COMPLETED or has any document data (except RESET status)
      if (isCompleted || (hasDocumentData && existingDocument.status !== "RESET")) {
        return res.status(400).json({
          msg: "You cannot reapply to this company. Please choose another company.",
        });
      }
    }

    // 4️⃣ Validate company status
    if (!company.isActive) {
      return res.status(400).json({ msg: "Company is disabled" });
    }

    if (company.selectedCount >= company.maxStudents) {
      return res.status(400).json({ msg: "Company limit reached" });
    }

    return res.json({
      msg: "Company selection confirmed",
    });
  } catch (err) {
    console.error("SELECT COMPANY ERROR:", err);
    return res.status(500).json({ msg: "Server error" });
  }
});



/* =========================================================
   ADD COMPANY (ADMIN)
========================================================= */
router.post("/", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const { name, website, location, estd, maxStudents, companyType } = req.body;

    if (!name || !website || !location || !estd || !maxStudents || !companyType) {
      return res.status(400).json({
        msg: "All fields including company type are required"
      });
    }

    const company = await Company.create({
      name,
      website,
      location,
      estd,
      maxStudents,
      companyType,
      isActive: true,
    });

    // 🔔 SOCKET UPDATE
    notifyDocumentsUpdated({ type: "company-updated", companyId: company._id });

    res.status(201).json(company);
  } catch (err) {
    console.error("POST /companies error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* =========================================================
   UPDATE COMPANY (ADMIN)
========================================================= */
router.put("/:id", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const { name, website, location, estd, maxStudents, companyType } = req.body;

    if (!name || !website || !location || !estd || !maxStudents || !companyType) {
      return res.status(400).json({
        msg: "All fields including company type are required"
      });
    }

    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ msg: "Company not found" });
    }

    // ❌ Prevent invalid maxStudents
    if (maxStudents < company.selectedCount) {
      return res.status(400).json({
        msg: "Max students cannot be less than selected students"
      });
    }

    company.name = name;
    company.website = website;
    company.location = location;
    company.estd = estd;
    company.maxStudents = maxStudents;
    company.companyType = companyType;

    await company.save();

    notifyDocumentsUpdated({ type: "company-updated", companyId: company._id });

    res.json(company);
  } catch (err) {
    console.error("PUT /companies/:id error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});


/* =========================================================
   TOGGLE COMPANY ACTIVE / INACTIVE (ADMIN)
========================================================= */
router.patch("/:id/toggle", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ msg: "Admin only" });
    }

    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ msg: "Company not found" });
    }

    company.isActive = !company.isActive;
    await company.save();

    // 🔔 SOCKET UPDATE
    notifyDocumentsUpdated({ type: "company-updated", companyId: company._id });

    res.json(company);
  } catch (err) {
    console.error("PATCH /companies/:id/toggle error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

export default router;
