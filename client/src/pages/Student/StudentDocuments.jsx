import { useState, useEffect } from "react";
import { useDocuments } from "../../context/DocumentContext";
import { ChevronDown, ChevronUp } from "lucide-react";
import CompanyFinalDocuments from "../Documentation/CompanyFinalDocuments";
import API from "../../services/api";
import toast from "react-hot-toast";

import { getSocket } from "../../socket";
import {
  downloadFinalPDF,
  downloadRegistrationPDF, downloadInternshipPDF
} from "../../utils/documentExport";
import DocumentTimeline from "../../components/DocumentTimeline";

const INTERNSHIP_FIELDS_ORDER = [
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


/* ================= FIELD ORDER ================= */

const INITIAL_FIELDS_ORDER = [
  "Full Name (As Per Aadhaar)",
  "Father Name",
  "Mother Name",
  "PAN Number",
  "Date Of Birth",
  "UAN Number",
  "Permanent Address (As Per Aadhaar)",
  "Offer Date (Not Holiday or Saturday or Sunday)",
  "Joining Date (Not Holiday or Saturday or Sunday)",
  "Joining CTC",
  "Joining Designation",

  // 🔧 FIXED KEYS ⬇️
  "Recent Hike Date (Not Holiday or Saturday or Sunday)",
  "Current CTC",
  "Current Designation",
  "Resignation Date (Not Holiday or Saturday or Sunday)",
  "Reliving or Last Working Day Date (Not Holiday or Saturday or Sunday)",

  "PF Required",
  "Highest Education Qualification",
  "Year of Pass",
  "Technology (Course Name)",
  "Bank Name",
  "Bank Account Number",
  "Bank Branch",
  "Bank IFSC Code",
  "Gender",
  "Marriage Status",
];

const RESET_REASONS = [
  { value: "NEW_EXPERIENCE", label: "Need documents for another company" },
  { value: "COMPANY_WITHDRAWN", label: "Company is no longer available" },
  { value: "BGV_FAILED", label: "BGV / verification issue" },
  { value: "DOCUMENT_ERROR", label: "Mistake in submitted documents" },
];

const FINAL_FIELDS_ORDER = [
  "Name",
  "Consultancy Name",
  "Employee ID",
  "Date of Joining (Not Holiday or Saturday or Sunday)",
  "Resignation Date (Not Holiday or Saturday or Sunday)",
  "Relieving Date (Not Holiday or Saturday or Sunday)",
  "Experience Letter Received Date (Not Holiday or Saturday or Sunday)",
];

function CompanyTypeBadge({ type }) {
  if (!type) return null;

  const normalized = type.toUpperCase();

  const config = {
    WITH_PF: {
      label: "With PF",
      className:
        "bg-cyan-600/20 text-cyan-400 border border-cyan-500/40",
    },
    WITHOUT_PF: {
      label: "Without PF",
      className:
        "bg-orange-600/20 text-orange-400 border border-orange-500/40",
    },
    INTERNSHIP: {
      label: "Internship",
      className:
        "bg-purple-600/20 text-purple-400 border border-purple-500/40",
    },
  };

  const badge = config[normalized];
  if (!badge) return null;

  return (
    <span
      className={`px-2 py-0.5 text-xs font-semibold rounded-full ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}

/* ================= MAIN ================= */

export default function StudentDocuments({ goToCompanies }) {
  const {
    myDocument,
    loadMyDocument,
    loadHistory, // ✅ ADD
    loadingMyDocument,
    history,
  } = useDocuments();

  const [showFinalForm, setShowFinalForm] = useState(false);
  const [openSection, setOpenSection] = useState(null);


  const [showResetModal, setShowResetModal] = useState(false);
  const [resetReasonType, setResetReasonType] = useState("");
  const [resetReasonNote, setResetReasonNote] = useState("");
  const [submittingReset, setSubmittingReset] = useState(false);
  const [companyTypeFilter, setCompanyTypeFilter] = useState("ALL");

  const [resetTargetCompanyType, setResetTargetCompanyType] = useState("");
  const [resetMode, setResetMode] = useState(null);




  /* ---------- LOAD ---------- */
  // ✅ SAFE: optional chaining
  const finalSubmitted = Boolean(
    myDocument?.finalFormData &&
    Object.keys(myDocument.finalFormData).length > 0
  );

  // ✅ CURRENT DOCUMENT (only ONE)
  const currentDoc =
    myDocument && myDocument.status === "ACTIVE"
      ? myDocument
      : null;


  // ✅ PREVIOUS DOCUMENTS (exclude current)
  const previousDocs = history.filter(
    d => d.status !== "ACTIVE"
  );


  // ✅ APPLY FILTER ONLY TO PREVIOUS
  const filteredHistory =
    companyTypeFilter === "ALL"
      ? previousDocs
      : previousDocs.filter(
        d => d.company?.companyType === companyTypeFilter
      );

  // ✅ UNIFIED COMPANY LIST (current + previous)
  const companyList = [
    ...(currentDoc ? [currentDoc] : []),
    ...filteredHistory,
  ];

  const companyType = myDocument?.company?.companyType;

  // ✅ Filter must match ACTIVE document company type (NOT ALL)
  const isFilterMatchingActiveCompany =
    companyTypeFilter !== "ALL" &&
    companyTypeFilter === myDocument?.company?.companyType;


  useEffect(() => {
    loadMyDocument();
    loadHistory();

    const socket = getSocket();

    const handler = (payload) => {
      if (payload?.type === "reset-rejected") {
        // 🔥 CRITICAL: Force reload and clear any pending state
        loadMyDocument();
        loadHistory();

        // Reset local states
        setShowResetModal(false);
        setResetTargetCompanyType("");
        setResetReasonType("");
        setResetReasonNote("");
        setResetMode(null);

        toast.error(payload.reason || "Reset rejected by admin", {
          duration: 4000,
        });
      }
    };

    socket.on("documents-updated", handler);
    return () => socket.off("documents-updated", handler);
  }, []);

  // 🔴 HANDLE ADMIN CANCEL FINAL (IMMEDIATE UI UPDATE)
  useEffect(() => {
    if (
      myDocument?.cancelledStage === "FINAL" &&
      Object.keys(myDocument.finalFormData || {}).length === 0
    ) {
      // 🔓 Close final form if open
      setShowFinalForm(false);

      // 🔁 Close FINAL accordion if it was open
      if (openSection === "FINAL") {
        setOpenSection(null);
      }
    }
  }, [myDocument?.cancelledStage]);

  if (loadingMyDocument) {
    return (
      <div className="bg-slate-800 p-8 rounded-2xl text-center">
        Loading documents...
      </div>
    );
  }

  if (!myDocument) {
    return (
      <div className="bg-slate-900 p-8 rounded-2xl text-center mt-6">
        <h3 className="text-xl font-bold text-cyan-400 mb-2">
          No Company Selected
        </h3>
        <p className="text-slate-400">
          Please select a company to start documentation.
        </p>
      </div>
    );
  }


  // ✅ If company selected but initial not submitted → show CTA
  if (
    myDocument?.status === "ACTIVE" &&
    Object.keys(myDocument.formData || {}).length === 0
  ) {
    return (
      <div className="bg-slate-900 p-8 rounded-2xl text-center">
        <h3 className="text-xl font-bold text-cyan-400 mb-2">
          Complete Initial Documents
        </h3>
        <p className="text-slate-400 mb-4">
          Please fill and submit your initial documents.
        </p>

        <button
          onClick={goToCompanies}
          className="bg-cyan-600 px-6 py-3 rounded-xl font-semibold"
        >
          Fill Initial Documents
        </button>
      </div>
    );
  }

  const initialApproved = myDocument.initialApproved;

  // ================= DERIVED STATES =================

  const isWithPfOrWithoutPf = companyType === "WITH_PF" || companyType === "WITHOUT_PF";

  const isInternshipSelected = companyType === "INTERNSHIP";

  const hasInitialApproved = myDocument?.initialApproved === true;
  const hasInitialRejected = myDocument?.cancelledStage === "INITIAL";

  const hasFinalSubmitted =
    Object.keys(myDocument?.finalFormData || {}).length > 0;

  const hasFinalApproved = myDocument?.finalApproved === true;
  const hasFinalRejected = myDocument?.cancelledStage === "FINAL";

  const isFinalPending =
    hasFinalSubmitted && !hasFinalApproved && !hasFinalRejected;

  // 🔥 GLOBAL RESET STATE - Check ALL documents for pending resets
  const pendingResetDocs = [
    ...(myDocument?.status === "RESET_REQUESTED" &&
      !myDocument?.resetRejectedAt  // Check if NOT rejected yet (resetRejectedAt is null)
      ? [myDocument]
      : []),
    ...history.filter(d =>
      d.status === "RESET_REQUESTED" &&
      !d.resetRejectedAt &&  // Same check here
      d._id !== myDocument?._id
    ),
  ];


  const hasAnyResetPending = pendingResetDocs.length > 0;

  // ✅ REQUIREMENT: hasActiveCycle = ANY document with status "ACTIVE"
  const hasActiveCycle =
    myDocument?.status === "ACTIVE" ||
    history.some(d => d.status === "ACTIVE");

  // ✅ REQUIREMENT: hasCompletedCompany (any company type with completed cycle)
  const hasCompletedCompany =
    myDocument?.status === "COMPLETED" ||
    history.some(doc => {
      const type = doc.companyTypeSnapshot || doc.company?.companyType;
      return (
        doc.status === "COMPLETED" ||
        (type === "INTERNSHIP" && doc.initialApproved === true) ||
        (type !== "INTERNSHIP" && doc.finalApproved === true)
      );
    });

  // ✅ REQUIREMENT: isMidCycleActive (WITH/WITHOUT_PF only)
  const isMidCycleActive =
    myDocument?.status === "ACTIVE" &&
    myDocument.company?.companyType !== "INTERNSHIP" && // Internship has no mid-cycle
    myDocument.initialApproved === true &&
    myDocument.finalApproved === false;

  // ✅ FINAL TERMINATION BUTTON
  // REQUIREMENT: status="ACTIVE" && initialApproved && !finalApproved
  const canShowFinalTerminationRequest =
    isMidCycleActive &&
    !hasAnyResetPending;

  // ✅ COMPANY UNLOCK BUTTON
  // REQUIREMENT: hasCompletedCompany && !hasActiveCycle
  const canShowCompanyUnlockRequest =
    !hasActiveCycle && // NO active document
    hasCompletedCompany && // At least one completed company type
    !hasAnyResetPending;

  // ✅ SUBMIT FINAL BUTTON (For WITH/WITHOUT_PF only, during mid-cycle)
  const canShowFinalButton =
    isMidCycleActive && // Same as termination condition
    !hasAnyResetPending;

  // ✅ ADD THIS FUNCTION AFTER THE BUTTON LOGIC:

  const getDocumentStatus = (doc) => {
    if (!doc) return "";

    const companyType = doc.company?.companyType || doc.companyTypeSnapshot;

    switch (doc.status) {
      case "ACTIVE":
        if (!doc.initialApproved) {
          return "Initial documents submitted - Waiting admin approval";
        } else if (doc.initialApproved && !doc.finalApproved) {
          if (companyType === "INTERNSHIP") {
            return "Internship documents submitted - Waiting approval";
          }
          return "Initial approved - Submit final documents";
        }
        break;

      case "COMPLETED":
        if (companyType === "INTERNSHIP") {
          return "✓ Internship completed";
        }
        return "✓ Cycle completed";

      case "RESET_REQUESTED":
        return "⏳ Reset request pending";

      case "RESET":
        return "↻ Reset approved - Select new company";

      default:
        return "";
    }
  };


  const finalViewData = finalSubmitted
    ? {
      Name: myDocument.formData["Full Name (As Per Aadhaar)"],
      "Consultancy Name": myDocument.company?.name,
      "Employee ID": myDocument.finalFormData.employeeId,
      "Date of Joining": myDocument.formData["Joining Date"],
      "Resignation Date": myDocument.finalFormData.resignationDate,
      "Relieving Date": myDocument.finalFormData.relievingDate,
      "Experience Letter Received Date":
        myDocument.finalFormData.experienceLetterDate,
    }
    : null;

  if (showFinalForm) {
    return <CompanyFinalDocuments onBack={() => setShowFinalForm(false)} />;
  }

  return (
    <div className="mt-5 bg-slate-900 p-6 rounded-2xl space-y-6 border border-cyan-500/40 ring-1 ring-cyan-500/30">
      {/* ✅ RESET APPROVED MESSAGE - Only show when reset was actually approved */}
      {(() => {
        // Check if this is a RESET document
        const isResetDocument = myDocument.status === "RESET" && myDocument?.resetTargetCompanyType;

        if (!isResetDocument) return null;

        // Check if there are OTHER completed documents of the same type
        const hasOtherCompletedDocumentOfSameType = history.some(d => {
          const type = d.companyTypeSnapshot || d.company?.companyType;
          const isCompleted = d.status === "COMPLETED" ||
            (type === "INTERNSHIP" && d.initialApproved) ||
            (type !== "INTERNSHIP" && d.finalApproved);

          return isCompleted &&
            type === myDocument.resetTargetCompanyType &&
            d._id !== myDocument._id; // Different document
        });

        // Only show banner if NO other completed document exists
        if (!hasOtherCompletedDocumentOfSameType) {
          return (
            <div className="bg-blue-900/20 border border-blue-500 rounded-xl p-4 text-center">
              <p className="text-blue-300">
                Reset approved. Please select a new company to continue.
              </p>
              <button
                onClick={goToCompanies}
                className="mt-3 bg-blue-600 px-5 py-2 rounded font-semibold"
              >
                Select New Company
              </button>
            </div>
          );
        }

        return null;
      })()}
      {myDocument?.resetRejectedReason &&
        !myDocument?.resetRejectedReadAt && (
          <div className="relative bg-red-900/20 border border-red-500 rounded-xl p-4 text-center animate-in fade-in slide-in-from-top-2 duration-300">

            <button
              onClick={async () => {
                await API.post(
                  `/documents/${myDocument._id}/mark-reset-rejected-read`
                );
                loadMyDocument();
              }}
              aria-label="Dismiss reset rejection message"
              className="absolute top-2 right-3 w-8 h-8 flex items-center justify-center rounded-full text-red-400 hover:text-red-300 hover:bg-red-500/20 focus:outline-none focus:ring-2 focus:ring-red-500/40 transition"
            >
              <span className="text-lg leading-none">×</span>
            </button>

            <h3 className="text-lg font-bold text-red-400 mb-1">
              ❌ Unlock Request Rejected
            </h3>

            <p className="text-slate-300 text-sm">
              {myDocument.resetRejectedReason}
            </p>
          </div>
        )}
      {/* 🔴 ADMIN CANCEL MESSAGE */}
      <CancelMessage stage={myDocument.cancelledStage} />
      {/* ⏳ RESET REQUEST PENDING MESSAGE (GLOBAL) */}
      {hasAnyResetPending &&
        pendingResetDocs.map((doc, idx) => {
          const type =
            doc.resetTargetCompanyType ||
            doc.companyTypeSnapshot ||
            doc.company?.companyType;

          return (
            <div
              key={idx}
              className="bg-yellow-900/20 border border-yellow-500 rounded-xl p-4"
            >
              <h3 className="text-yellow-300 font-bold text-lg mb-1">
                ⏳ Reset Request Pending
              </h3>

              <div className="mt-2">
                <CompanyTypeBadge type={type} />
              </div>

              <p className="text-slate-300 text-sm mt-2">
                You requested to unlock{" "}
                <span className="font-semibold text-white">
                  {type?.replace("_", " ")}
                </span>{" "}
                documents.
                <br />
                Admin review is in progress.
              </p>
            </div>
          );
        })}
      {/* ================= COMPANY TYPE FILTER ================= */}
      <div className="flex gap-3 items-center">
        <label className="text-sm text-slate-400">
          Filter by Company Type:
        </label>

        <select
          value={companyTypeFilter}
          onChange={e => setCompanyTypeFilter(e.target.value)}
          className="bg-slate-800 border border-slate-700 px-4 py-2 rounded text-white"
        >
          <option value="ALL">All Companies</option>
          <option value="WITH_PF">With-PF</option>
          <option value="WITHOUT_PF">Without-PF</option>
          <option value="INTERNSHIP">Internship</option>
        </select>
      </div>

      {/* ================= COMPANY LIST ================= */}
      <div className="space-y-4">
        {companyList.map(doc => {
          const isCurrent = doc._id === currentDoc?._id;

          // ✅ DEFINE THIS
          const sectionKey = isCurrent ? "CURRENT" : `HISTORY_${doc._id}`;

          // ✅ Filter applies ONLY to current company
          if (
            isCurrent &&
            companyTypeFilter !== "ALL" &&
            doc.company?.companyType !== companyTypeFilter
          ) {
            return null;
          }
          return (
            <ExpandableSection
              key={doc._id}
              open={openSection === sectionKey}
              toggle={() =>
                setOpenSection(openSection === sectionKey ? null : sectionKey)
              }
              title={
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-medium">
                    {doc.company?.name}
                  </span>

                  {/* COMPANY TYPE BADGE */}
                  <CompanyTypeBadge type={doc.company?.companyType} />

                  {/* CURRENT / PREVIOUS */}
                  {isCurrent ? (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-green-700/30 text-green-400 border border-green-600">
                      Current
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-slate-700 text-slate-400 border border-slate-600">
                      Previous
                    </span>
                  )}
                </div>
              }
            >
              {/* TIMELINE */}
              <DocumentTimeline doc={doc} />

              {/* INITIAL DOCUMENTS */}
              <h4 className="text-sm font-semibold text-cyan-300 mt-4 mb-2">
                Initial Documents
              </h4>

              <ReadOnlyFields
                data={doc.formData}
                order={
                  doc.company?.companyType === "INTERNSHIP"
                    ? INTERNSHIP_FIELDS_ORDER
                    : INITIAL_FIELDS_ORDER
                }
              />

              <div className="flex gap-3 mt-4 flex-wrap">

                {/* 🟣 INTERNSHIP INITIAL DOCUMENT */}
                {doc.company?.companyType === "INTERNSHIP" && (
                  <button
                    onClick={() =>
                      downloadInternshipPDF(doc.company?.name, doc.formData)
                    }
                    className="bg-purple-600 px-5 py-2 rounded font-semibold"
                  >
                    Download Internship Documents
                  </button>
                )}

                {/* 🔵 REGISTRATION INITIAL DOCUMENT */}
                {doc.company?.companyType !== "INTERNSHIP" && (
                  <button
                    onClick={() =>
                      downloadRegistrationPDF(doc.company?.name, doc.formData)
                    }
                    className="bg-indigo-600 px-5 py-2 rounded font-semibold"
                  >
                    Download Registration Documents
                  </button>
                )}
              </div>

              {/* FINAL DOCUMENTS */}
              {doc.company?.companyType !== "INTERNSHIP" &&
                Object.keys(doc.finalFormData || {}).length > 0 && (
                  <>
                    <h4 className="text-sm font-semibold text-green-400 mt-4 mb-2">
                      Final Documents
                    </h4>

                    <ReadOnlyFields
                      data={{
                        Name: doc.formData?.["Full Name (As Per Aadhaar)"],
                        "Consultancy Name": doc.company?.name,
                        "Employee ID": doc.finalFormData?.employeeId,

                        "Date of Joining (Not Holiday or Saturday or Sunday)":
                          doc.formData?.["Joining Date (Not Holiday or Saturday or Sunday)"],

                        "Resignation Date (Not Holiday or Saturday or Sunday)":
                          doc.finalFormData?.resignationDate,

                        "Relieving Date (Not Holiday or Saturday or Sunday)":
                          doc.finalFormData?.relievingDate,

                        "Experience Letter Received Date (Not Holiday or Saturday or Sunday)":
                          doc.finalFormData?.experienceLetterDate,
                      }}
                      order={FINAL_FIELDS_ORDER}
                    />
                    <div className="mt-4">
                      <button
                        onClick={() =>
                          downloadFinalPDF(
                            doc.company?.name,
                            doc.formData,
                            doc.finalFormData
                          )
                        }
                        className="bg-green-600 px-6 py-3 rounded-xl font-semibold"
                      >
                        Download Final Documents
                      </button>
                    </div>
                  </>
                )}
            </ExpandableSection>
          );
        })}
      </div>

      {/* ================= ACTION BUTTONS ================= */}
      <div className="flex gap-4 flex-wrap">

        {/* SUBMIT FINAL (ONLY FOR WITH_PF / WITHOUT_PF) */}
        {/* SUBMIT FINAL DOCUMENTS */}
        {canShowFinalButton && (
          <button
            onClick={() => setShowFinalForm(true)}
            className="bg-cyan-600 px-6 py-3 rounded-xl font-semibold"
          >
            Submit Final Documents
          </button>
        )}

        {/* FINAL TERMINATION (mid-cycle) */}
        {canShowFinalTerminationRequest && (
          <button
            onClick={() => {
              setResetMode("FINAL_TERMINATION");
              setShowResetModal(true);
            }}
            className="bg-orange-600 px-6 py-3 rounded-xl font-semibold"
          >
            Final Termination Request
          </button>
        )}

        {/* COMPANY UNLOCK (post-completion) */}
        {canShowCompanyUnlockRequest && (
          <button
            onClick={() => {
              setResetMode("COMPANY_UNLOCK");
              setShowResetModal(true);
            }}
            className="bg-red-600 px-6 py-3 rounded-xl font-semibold"
          >
            Company Unlock Request
          </button>
        )}
      </div>
      {showResetModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <div className="bg-slate-900 w-full max-w-md rounded-2xl p-6 border border-slate-700">
            <h3 className="text-xl font-bold text-cyan-400 mb-4">
              {resetMode === "COMPANY_UNLOCK"
                ? "Company Unlock Request"
                : "Final Termination Request"}
            </h3>

            {/* Target Company Type */}
            {resetMode === "COMPANY_UNLOCK" && (
              <>
                <label className="block text-sm text-slate-400 mb-1">
                  Select Company Type *
                </label>

                <select
                  value={resetTargetCompanyType}
                  onChange={e => setResetTargetCompanyType(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded p-2 mb-4"
                >
                  <option value="">Select company type</option>

                  {["WITH_PF", "WITHOUT_PF", "INTERNSHIP"]
                    .filter(type =>
                      history.some(d =>
                        (d.companyTypeSnapshot || d.company?.companyType) === type &&
                        (type === "INTERNSHIP"
                          ? d.initialApproved
                          : d.finalApproved)
                      )
                    )
                    .map(type => (
                      <option key={type} value={type}>
                        {type.replace("_", " ")}
                      </option>
                    ))}
                </select>
              </>
            )}
            {/* Reason Dropdown */}
            <label className="block text-sm text-slate-400 mb-1">
              Reason *
            </label>
            <select
              value={resetReasonType}
              onChange={e => setResetReasonType(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded p-2 mb-4"
            >
              <option value="">Select a reason</option>
              {RESET_REASONS.map(r => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            {/* Optional Note */}
            <label className="block text-sm text-slate-400 mb-1">
              Additional Note (optional)
            </label>
            <textarea
              value={resetReasonNote}
              onChange={e => setResetReasonNote(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded p-2 mb-5"
              rows={3}
              placeholder="Explain briefly if needed"
            />

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowResetModal(false);
                  setResetTargetCompanyType("");
                  setResetReasonType("");
                  setResetReasonNote("");
                  setResetMode(null);
                }}
                className="bg-red-600 px-5 py-2 rounded"
                disabled={submittingReset}
              >
                Cancel
              </button>
              <button
                disabled={!resetReasonType || submittingReset}
                onClick={async () => {
                  try {
                    if (!myDocument) {
                      toast.error("No active document found");
                      return;
                    }
                    const targetCompanyType =
                      resetMode === "FINAL_TERMINATION"
                        ? myDocument.company?.companyType
                        : resetTargetCompanyType;

                    if (!targetCompanyType) {
                      toast.error("Please select a company type");
                      return;
                    }
                    setSubmittingReset(true);
                    await API.post(`/documents/request-reset`, {
                      reasonType: resetReasonType,
                      reason: resetReasonNote,
                      targetCompanyType,
                      mode:
                        resetMode === "FINAL_TERMINATION"
                          ? "MID_CYCLE"
                          : "UNLOCK",
                    });
                    setShowResetModal(false);
                    setResetReasonType("");
                    setResetReasonNote("");
                    loadMyDocument();
                    loadHistory();
                  } finally {
                    setSubmittingReset(false);
                  }
                }}
                className="bg-green-600 px-5 py-2 rounded"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )
      }
    </div >
  );
}

/* ================= CANCEL MESSAGE ================= */

function CancelMessage({ stage }) {
  if (!stage) return null;

  return (
    <div className="bg-red-900/20 border border-red-500 rounded-xl p-4 text-center">
      <h3 className="text-lg font-bold text-red-400 mb-1">
        ❌ Documents Rejected by Admin
      </h3>

      <p className="text-slate-300">
        {stage === "INITIAL"
          ? "Your initial documents were rejected. Please submit initial documents again."
          : "Your final documents were rejected. Please submit final documents again. or Reset request new company unlock"}
      </p>
    </div>
  );
}

/* ================= STATUS CARD ================= */

function StatusCard({ title, appliedAt, receivedAt, approved }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-2">
      <h3 className="text-lg font-semibold text-cyan-300">{title}</h3>

      <p className="text-sm text-slate-300">
        <span className="text-slate-400">Applied:</span>{" "}
        {appliedAt ? new Date(appliedAt).toLocaleDateString() : "-"}
      </p>

      <p className="text-sm text-slate-300">
        <span className="text-slate-400">Received:</span>{" "}
        {receivedAt ? new Date(receivedAt).toLocaleDateString() : "-"}
      </p>

      {approved ? (
        <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-green-600/20 text-green-400 border border-green-500/30">
          Approved
        </span>
      ) : (
        <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-yellow-600/20 text-yellow-300 border border-yellow-500/30">
          Pending
        </span>
      )}
    </div>
  );
}

/* ================= EXPANDABLE ================= */

function ExpandableSection({ title, open, toggle, children }) {
  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700">
      <button
        onClick={toggle}
        className="w-full px-5 py-4 flex justify-between items-center font-semibold text-white"
      >
        {title}
        {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
      </button>
      {open && <div className="p-5">{children}</div>}
    </div>
  );
}

/* ================= READ ONLY ================= */

function ReadOnlyFields({ data, order }) {
  return (
    <div className="grid md:grid-cols-2 gap-3">
      {order
        .filter(k => data?.[k] !== undefined)
        .map(k => (
          <div key={k} className="bg-slate-900 p-3 rounded">
            <div className="text-xs text-slate-400">{k}</div>
            <div className="text-white">{data[k]}</div>
          </div>
        ))}
    </div>
  );
}


/* ================= ACTION BUTTONS ================= */

function ActionButtons({ onPdf }) {
  return (
    <div className="flex gap-3 mt-4">
      <button
        onClick={onPdf}
        className="bg-indigo-600 px-5 py-2 rounded font-semibold"
      >
        Download PDF
      </button>
    </div>
  );
}