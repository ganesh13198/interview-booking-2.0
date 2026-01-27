import mongoose from "mongoose";

const DocumentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true, // 🔥 IMPORTANT
      index: true,
    },

    companyTypeSnapshot: {
      type: String,
      enum: ["WITH_PF", "WITHOUT_PF", "INTERNSHIP"],
      index: true,
    },


    status: {
      type: String,
      enum: ["ACTIVE", "RESET_REQUESTED", "RESET", "COMPLETED"],
      default: "ACTIVE",
      index: true,
    },

    /* ---------------- CYCLE COMPLETION TIMESTAMP ---------------- */
    cycleCompletedAt: {  // ✅ ADD THIS FIELD
      type: Date
    },

    /* ---------------- RESET INFO ---------------- */
    resetReasonType: {
      type: String,
      enum: [
        "NEW_EXPERIENCE",
        "COMPANY_WITHDRAWN",
        "BGV_FAILED",
        "DOCUMENT_ERROR",
      ],
      default: "DOCUMENT_ERROR",
    },
    resetAt: Date,

    resetTargetCompanyType: {
      type: String,
      enum: ["WITH_PF", "WITHOUT_PF", "INTERNSHIP"],
    },

    resetNote: {
      type: String,
      trim: true,
    },
    resetRejectedReason: String,
    resetRejectedAt: Date,
    resetRejectedReadAt: Date,


    /* ---------------- INITIAL ---------------- */
    formData: { type: Object, default: {} },
    initialAppliedAt: Date,
    initialApproved: { type: Boolean, default: false },
    initialApprovedAt: Date,

    finalRequired: {
      type: Boolean,
      default: true,
    },

    /* ---------------- FINAL ---------------- */
    finalFormData: { type: Object, default: {} },
    finalAppliedAt: Date,
    finalApproved: { type: Boolean, default: false },
    finalApprovedAt: Date,

    /* ---------------- CANCELLATION INFO ---------------- */
    cancelledStage: {
      type: String,
      enum: ["INITIAL", "FINAL"],
    },
    cancelledAt: Date,
  },
  { timestamps: true }
);

/* =====================================================
   INDEXES (CRITICAL)
===================================================== */

// ✅ Only ONE ACTIVE document per student
DocumentSchema.index(
  { student: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: "ACTIVE" } }
);

// ✅ Prevent reapply to SAME company after RESET (FAST QUERY)
DocumentSchema.index({ student: 1, company: 1, status: 1 });

export default mongoose.model("Document", DocumentSchema);
