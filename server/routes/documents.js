import express from "express";
import auth from "../middleware/auth.js";
import Document from "../models/Document.js";
import Company from "../models/Company.js";
import { notifyDocumentsUpdated, notifyStudentApproved } from "../server.js";

const router = express.Router();

function validateInternshipInitial(formData = {}) {
  const errors = {};

  const requiredFields = [
    "Full Name (As Per Aadhaar)",
    "Father Name",
    "Mother Name",
    "Date Of Birth",
    "Offer Date",
    "Joining Date",
    "Joining Designation",
    "Current Designation",
    "Resignation Date",
    "Reliving Date (Last Working Day)",
    "Highest Education Qualification",
    "Year of Pass",
    "Technology (Course Name)",
    "Gender",
    "Permanent Address (As Per Aadhaar)",
  ];

  requiredFields.forEach(field => {
    if (!formData[field]) {
      errors[field] = `${field} is required`;
    }
  });

  if (formData["Year of Pass"] && !/^\d{4}$/.test(formData["Year of Pass"])) {
    errors["Year of Pass"] = "Year of Pass must be 4 digits";
  }

  return errors;
}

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

// In your backend routes/documents.js file
/* ---------- GET MY DOCUMENT ---------- */
router.get("/me", auth, async (req, res) => {
  try {
    // 🔥 CRITICAL FIX: Get ALL documents and find the most relevant one
    const docs = await Document.find({
      student: req.user._id,
      status: { $in: ["ACTIVE", "RESET_REQUESTED", "RESET", "COMPLETED"] },
    })
      .populate("company", "name companyType")
      .sort({ createdAt: -1 });

    // 🔥 LOGIC: Find the most relevant document for the student
    let relevantDoc = null;
    
    // Priority order:
    // 1. ACTIVE document
    // 2. RESET document (unused reset)
    // 3. RESET_REQUESTED document
    // 4. Latest COMPLETED document
    
    const activeDoc = docs.find(d => d.status === "ACTIVE");
    const resetDoc = docs.find(d => d.status === "RESET");
    const resetRequestedDoc = docs.find(d => d.status === "RESET_REQUESTED");
    const completedDoc = docs.find(d => d.status === "COMPLETED");

    if (activeDoc) {
      relevantDoc = activeDoc;
    } else if (resetDoc) {
      relevantDoc = resetDoc;
    } else if (resetRequestedDoc) {
      relevantDoc = resetRequestedDoc;
    } else if (completedDoc) {
      relevantDoc = completedDoc;
    }

    console.log("GET /me - Document selection:", {
      totalDocs: docs.length,
      active: activeDoc?._id,
      reset: resetDoc?._id,
      resetRequested: resetRequestedDoc?._id,
      completed: completedDoc?._id,
      selected: relevantDoc?._id,
      selectedStatus: relevantDoc?.status,
      resetTarget: relevantDoc?.resetTargetCompanyType
    });

    res.json(relevantDoc || null);
  } catch (err) {
    console.error("GET /me error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/* ---------- SUBMIT INITIAL DOCUMENTS ---------- */
router.post("/", auth, async (req, res) => {
  const { formData, companyId } = req.body;

  // ✅ FETCH COMPANY ONCE
  const company = await Company.findById(companyId);
  if (!company) {
    return res.status(404).json({ msg: "Company not found" });
  }

  // ✅ VALIDATION BASED ON COMPANY TYPE
  const errors =
    company.companyType === "INTERNSHIP"
      ? validateInternshipInitial(formData)
      : validateInitial(formData);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  // 🔒 CHECK ACTIVE DOCUMENT
  let exists = await Document.findOne({
    student: req.user._id,
    status: "ACTIVE",
  }).populate("company", "companyType");

  // ❌ Different companyType → allow new document
  if (exists) {
    return res.status(400).json({
      msg: "You already have an active document. Complete or reset it first.",
    });
  }

  // 🆕 CREATE DOCUMENT IF NOT EXISTS
  if (!exists) {
    exists = await Document.create({
      student: req.user._id,
      company: companyId,
      companyTypeSnapshot: company.companyType, // ✅ ADD THIS LINE
      status: "ACTIVE",
      finalRequired: company.companyType !== "INTERNSHIP",
    });

    // 🔒 LOCK COMPANY SLOT
    company.selectedCount += 1;
    await company.save();
  }

  // 🚫 BLOCK RESET STATES
  if (exists.status === "RESET") {
    return res.status(400).json({
      msg: "Please select a company again before submitting documents",
    });
  }

  if (exists.status === "RESET_REQUESTED") {
    return res.status(400).json({
      msg: "Reset requested. Initial submission locked.",
    });
  }

  // ✅ SAVE INITIAL DOCUMENTS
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

  const doc = await Document.findOne({
    student: req.user._id,
    status: "ACTIVE",
  }).populate("company", "companyType");

  if (!doc) {
    return res.status(404).json({
      msg: "No active document found",
    });
  }

  // ✅ REQUIREMENT: Internship has NO final documents
  if (doc.company.companyType === "INTERNSHIP") {
    return res.status(400).json({
      msg: "Internship does not require final documents"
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
    .populate("company", "name companyType");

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

    // ✅ INTERNSHIP: Initial approval = CYCLE COMPLETE (no final)
    if (doc.company?.companyType === "INTERNSHIP") {
      doc.status = "COMPLETED";
      doc.cycleCompletedAt = new Date();

      // Release company slot immediately
      if (doc.company.selectedCount > 0) {
        doc.company.selectedCount -= 1;
        await doc.company.save();
      }
    }

    notifyStudentApproved(doc.student.toString());
  }

  /* ---------- FINAL APPROVAL ---------- */
  if (type === "final") {
    // ✅ REQUIREMENT: Internship has NO final approval
    if (doc.company?.companyType === "INTERNSHIP") {
      return res.status(400).json({
        msg: "Internship does not have final documents"
      });
    }

    if (!doc.finalApproved) {
      doc.finalApproved = true;
      doc.finalApprovedAt = new Date();
      doc.status = "COMPLETED";
      doc.cycleCompletedAt = new Date();

      // 🔥 CLEAR reset restriction after completing a cycle
      doc.resetTargetCompanyType = undefined;

      if (doc.company && doc.company.selectedCount > 0) {
        doc.company.selectedCount -= 1;
        await doc.company.save();
      }

      notifyStudentApproved(doc.student.toString());
    }
  }

  await doc.save();
  notifyDocumentsUpdated({ type: `${type}-approved` });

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

    // ✅ SET TO RESET STATUS (this unlocks the company type)
    doc.status = "RESET";

    doc.resetReasonType = req.body.reasonType || "DOCUMENT_ERROR";
    doc.resetNote = req.body.reason || "Documentation issue";
    doc.resetAt = new Date();

    // 🔥 IMPORTANT: DO NOT clear resetTargetCompanyType
    // Frontend needs this to know which company type to unlock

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

// ---------- ADMIN REJECT RESET REQUEST ----------
router.post("/:id/reject-reset", auth, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.sendStatus(403);
  }

  const { reason } = req.body;

  const doc = await Document.findById(req.params.id).populate(
    "company",
    "companyType"
  );

  if (!doc || doc.status !== "RESET_REQUESTED") {
    return res.status(400).json({ msg: "No reset request" });
  }

  // ✅ CORRECT LOGIC BASED ON YOUR REQUIREMENTS:
  if (doc.resetMode === "UNLOCK") {
    // 🔥 UNLOCK REQUEST REJECTED
    // Student was at COMPLETED, requesting to unlock same type again
    // Rejection means: Stay at COMPLETED, can request again later
    doc.status = "COMPLETED";

  } else if (doc.resetMode === "MID_CYCLE") {
    // 🔥 MID-CYCLE TERMINATION REQUEST REJECTED  
    // Student was in ACTIVE mid-cycle (initialApproved=true, finalApproved=false)
    // Rejection means: Continue the cycle (back to ACTIVE)
    doc.status = "ACTIVE";

  } else {
    // Default fallback (shouldn't happen with your frontend)
    doc.status = "COMPLETED";
  }

  // 🔔 rejection metadata (student sees this message)
  doc.resetRejectedReason = reason || "Reset request rejected by admin";
  doc.resetRejectedAt = new Date();
  doc.resetRejectedReadAt = null; // Mark as unread

  // 🧹 IMPORTANT: clear reset flags so UI resets properly
  doc.resetReasonType = undefined;
  doc.resetNote = undefined;
  doc.resetTargetCompanyType = undefined;
  doc.resetMode = undefined;

  await doc.save();

  notifyDocumentsUpdated({
    type: "reset-rejected",
    studentId: doc.student.toString(),
    reason: doc.resetRejectedReason,
  });

  res.json({ msg: "Reset rejected successfully" });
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
      .populate("company", "name companyType")
      .select(
        "status company companyTypeSnapshot formData finalFormData initialApproved finalApproved cancelledStage initialAppliedAt finalAppliedAt createdAt resetRejectedReason resetRejectedReadAt resetTargetCompanyType resetMode"
      )
      .sort({ createdAt: -1 });

    res.json(docs);
  } catch (err) {
    console.error("GET /documents/history error:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ---------- STUDENT REQUEST RESET (GLOBAL + EXPLICIT) ----------
router.post("/request-reset", auth, async (req, res) => {
  try {
    const { reasonType, reason, targetCompanyType, mode } = req.body;

    if (!targetCompanyType) {
      return res.status(400).json({
        msg: "Target company type is required",
      });
    }

    // 🔒 Only one reset at a time
    const existingReset = await Document.findOne({
      student: req.user._id,
      status: "RESET_REQUESTED",
    });

    if (existingReset) {
      return res.status(400).json({
        msg: "Another reset request is already pending. Please wait for admin approval.",
      });
    }

    // 🔒 Block new reset if a RESET cycle already exists
    const activeResetCycle = await Document.findOne({
      student: req.user._id,
      status: "RESET",
    }).populate("company", "name companyType");

    if (activeResetCycle) {
      // Get detailed information about the RESET document
      const resetCompanyType = activeResetCycle.resetTargetCompanyType || 
                              activeResetCycle.companyTypeSnapshot || 
                              activeResetCycle.company?.companyType;
      const resetCompanyName = activeResetCycle.company?.name || "Previous Company";
      const resetAtDate = activeResetCycle.resetAt ? 
                         new Date(activeResetCycle.resetAt).toLocaleDateString() : 
                         "recently";
      
      return res.status(400).json({
        msg: `Please complete your current reset cycle before requesting another.`,
        details: {
          resetStatus: "RESET_APPROVED_NOT_USED",
          currentReset: {
            companyName: resetCompanyName,
            companyType: resetCompanyType,
            resetApprovedAt: resetAtDate,
            message: `You have an approved reset for ${resetCompanyType.replace("_", " ")} companies (${resetCompanyName}). Please select a new company to continue.`
          },
          actionRequired: "SELECT_NEW_COMPANY",
          instructions: `Go to company selection, choose "${resetCompanyType.replace("_", " ")}" type, and select a new company.`
        }
      });
    }

    // 🔒 Check for ACTIVE document (for UNLOCK requests)
    if (mode === "UNLOCK") {
      const activeDocument = await Document.findOne({
        student: req.user._id,
        status: "ACTIVE"
      }).populate("company", "name companyType");

      if (activeDocument) {
        return res.status(400).json({
          msg: "Cannot request unlock while a document cycle is active.",
          details: {
            currentCycle: {
              companyName: activeDocument.company?.name || "Current Company",
              companyType: activeDocument.company?.companyType || activeDocument.companyTypeSnapshot,
              status: activeDocument.status,
              stage: activeDocument.initialApproved ? 
                     (activeDocument.finalApproved ? "COMPLETED" : "MID_CYCLE") : 
                     "INITIAL_SUBMITTED",
              message: `You currently have an active document cycle with ${activeDocument.company?.name || "current company"}.`
            },
            actionRequired: "COMPLETE_OR_TERMINATE_CURRENT",
            instructions: `Complete your current document cycle or use "Final Termination Request" first.`
          }
        });
      }
    }

    let doc = null;

    /* ================= MID-CYCLE TERMINATION ================= */
    if (mode === "MID_CYCLE") {
      doc = await Document.findOne({
        student: req.user._id,
        status: "ACTIVE",
        initialApproved: true,
        finalApproved: false,
      }).populate("company", "name companyType");

      if (!doc) {
        // Check what the student actually has
        const currentActiveDoc = await Document.findOne({
          student: req.user._id,
          status: "ACTIVE",
        }).populate("company", "name companyType");

        if (currentActiveDoc) {
          return res.status(400).json({
            msg: "No active mid-cycle document found for termination.",
            details: {
              currentDocument: {
                companyName: currentActiveDoc.company?.name,
                companyType: currentActiveDoc.company?.companyType,
                initialApproved: currentActiveDoc.initialApproved,
                finalApproved: currentActiveDoc.finalApproved,
                stage: currentActiveDoc.initialApproved ? 
                       (currentActiveDoc.finalApproved ? "COMPLETED" : "MID_CYCLE") : 
                       "INITIAL_SUBMITTED",
                message: `Your current document with ${currentActiveDoc.company?.name} is at "${currentActiveDoc.initialApproved ? 'Initial Approved' : 'Initial Submitted'}" stage.`
              }
            }
          });
        }
        
        return res.status(400).json({
          msg: "No active mid-cycle document found",
        });
      }
    }

    /* ================= COMPANY UNLOCK ================= */
    if (mode === "UNLOCK") {
      // Check if any ACTIVE document exists (ANY status = "ACTIVE")
      const activeDocument = await Document.findOne({
        student: req.user._id,
        status: "ACTIVE"
      }).populate("company", "name companyType");

      if (activeDocument) {
        return res.status(400).json({
          msg: "Cannot request unlock while a document cycle is active.",
          details: {
            currentCycle: {
              companyName: activeDocument.company?.name,
              companyType: activeDocument.company?.companyType,
              status: activeDocument.status,
              stage: activeDocument.initialApproved ? 
                     (activeDocument.finalApproved ? "COMPLETED" : "MID_CYCLE") : 
                     "INITIAL_SUBMITTED",
              message: `You have an active document cycle with ${activeDocument.company?.name}.`
            },
            actionRequired: "COMPLETE_OR_TERMINATE_CURRENT",
            instructions: `Complete your current document cycle or use "Final Termination Request" first.`
          }
        });
      }

      // Find completed document for the target company type
      doc = await Document.findOne({
        student: req.user._id,
        companyTypeSnapshot: targetCompanyType,
        $or: [
          {
            companyTypeSnapshot: "INTERNSHIP",
            initialApproved: true,
          },
          {
            companyTypeSnapshot: { $in: ["WITH_PF", "WITHOUT_PF"] },
            finalApproved: true,
          },
        ],
      })
        .populate("company", "name companyType")
        .sort({ createdAt: -1 });

      if (!doc) {
        // Check what documents the student actually has
        const studentDocs = await Document.find({
          student: req.user._id,
        }).populate("company", "name companyType");

        const completedTypes = studentDocs
          .filter(d => {
            const type = d.companyTypeSnapshot || d.company?.companyType;
            if (type === "INTERNSHIP") return d.initialApproved;
            return d.finalApproved;
          })
          .map(d => d.companyTypeSnapshot || d.company?.companyType);

        return res.status(404).json({
          msg: `No completed document found for ${targetCompanyType.replace("_", " ")} companies.`,
          details: {
            availableCompletedTypes: [...new Set(completedTypes)],
            yourDocuments: studentDocs.map(d => ({
              companyName: d.company?.name,
              companyType: d.companyTypeSnapshot || d.company?.companyType,
              status: d.status,
              initialApproved: d.initialApproved,
              finalApproved: d.finalApproved,
              completed: (d.companyTypeSnapshot === "INTERNSHIP" && d.initialApproved) ||
                        (d.companyTypeSnapshot !== "INTERNSHIP" && d.finalApproved)
            })),
            instructions: completedTypes.length > 0 ? 
                         `You can request unlock for: ${completedTypes.join(", ").replace(/_/g, " ")}` :
                         "You don't have any completed document cycles yet."
          }
        });
      }
    }

    /* ================= SAVE RESET ================= */
    doc.status = "RESET_REQUESTED";
    doc.resetReasonType = reasonType || "DOCUMENT_ERROR";
    doc.resetNote = reason || "Student requested reset";
    doc.resetTargetCompanyType = targetCompanyType;
    doc.resetMode = mode;

    // 🔥 CLEAR previous rejection flags when making NEW request
    doc.resetRejectedReason = undefined;
    doc.resetRejectedAt = undefined;
    doc.resetRejectedReadAt = undefined;

    await doc.save();

    notifyDocumentsUpdated({
      type: "reset-requested",
      studentId: doc.student.toString(),
    });

    res.json({
      msg: "Reset request sent to admin successfully",
      details: {
        requestType: mode === "UNLOCK" ? "COMPANY_UNLOCK" : "MID_CYCLE_TERMINATION",
        targetCompanyType: targetCompanyType,
        companyName: doc.company?.name,
        submittedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    console.error("GLOBAL RESET ERROR:", err);
    res.status(500).json({ 
      msg: "Server error",
      error: err.message 
    });
  }
});


export default router;