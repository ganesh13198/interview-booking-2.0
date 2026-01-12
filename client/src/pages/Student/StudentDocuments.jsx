import { useState, useEffect } from "react";
import { useDocuments } from "../../context/DocumentContext";
import { ChevronDown, ChevronUp } from "lucide-react";
import CompanyFinalDocuments from "../Documentation/CompanyFinalDocuments";
import API from "../../services/api";
import toast from "react-hot-toast";

import { getSocket } from "../../socket";
import {
  downloadFinalPDF,
  downloadRegistrationPDF,
} from "../../utils/documentExport";
import DocumentTimeline from "../../components/DocumentTimeline";

/* ================= FIELD ORDER ================= */

const INITIAL_FIELDS_ORDER = [
  "Full Name (As Per Aadhaar)",
  "Father Name",
  "Mother Name",
  "PAN Number",
  "Date Of Birth",
  "UAN Number",
  "Permanent Address (As Per Aadhaar)",
  "Offer Date",
  "Joining Date",
  "Joining CTC",
  "Joining Designation",

  // 🔧 FIXED KEYS ⬇️
  "Recent Hike Date",
  "Current CTC",
  "Current Designation",
  "Resignation Date (Not on Weekend or Holiday)",
  "Reliving or Last Working Day Date (Not on Weekend or Holiday)",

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
  "Date of Joining",
  "Resignation Date",
  "Relieving Date",
  "Experience Letter Received Date",
];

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


  /* ---------- LOAD ---------- */
  // ✅ SAFE: optional chaining
  const finalSubmitted = Boolean(
    myDocument?.finalFormData &&
    Object.keys(myDocument.finalFormData).length > 0
  );


  useEffect(() => {
    loadMyDocument();
    loadHistory();

    const socket = getSocket();

    const handler = (payload) => {
      if (payload?.type === "reset-rejected") {
        loadMyDocument();
        toast.error(payload.reason || "Reset rejected by admin", {
          duration: 4000,
        });

        loadMyDocument();
        loadHistory();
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
      <div className="bg-slate-900 p-8 rounded-2xl text-center">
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

  // ================= REQUEST NEW COMPANY VISIBILITY LOGIC =================

  const isActiveOrCompleted =
    myDocument.status === "ACTIVE" || myDocument.status === "COMPLETED";

  const isResetState =
    ["RESET", "RESET_REQUESTED"].includes(myDocument.status);

  const showRequestNewCompany =
    myDocument.initialApproved === true &&
    isActiveOrCompleted &&
    !isResetState &&
    (
      finalSubmitted === false ||
      myDocument.finalApproved === true
    );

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
      <div className="flex items-center gap-3 mb-2">
        <h2 className="text-2xl font-bold text-cyan-400">
          {myDocument.company?.name}
        </h2>

        <span className="px-3 py-1 text-xs font-semibold rounded-full
    bg-green-600/20 text-green-400 border border-green-500/30">
          Current Company
        </span>
      </div>

      {/* ✅ RESET APPROVED MESSAGE */}
      {myDocument.status === "RESET" && (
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
      )}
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

      {/* ================= PREVIOUS COMPANIES ================= */}
      {history?.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-300 flex items-center gap-2">
            Previous Companies
            <span className="text-xs text-slate-400 font-normal">
              (Past Applications)
            </span>
          </h2>
          {history.map((doc, index) => (
            <ExpandableSection
              open={openSection === `HISTORY_${doc._id}`}
              toggle={() =>
                setOpenSection(
                  openSection === `HISTORY_${doc._id}`
                    ? null
                    : `HISTORY_${doc._id}`
                )
              }
              title={
                <div className="flex items-center gap-3">
                  <span>{index + 1}. {doc.company?.name}</span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-slate-700 text-slate-400 border border-slate-600">
                    Previous
                  </span>
                </div>
              }
            >
              {/* 📌 Timeline */}
              <div className="mb-4">
                <DocumentTimeline doc={doc} />
              </div>

              {/* INITIAL DOCUMENTS */}
              <h4 className="text-sm font-semibold text-cyan-300 mb-2">
                Initial Documents
              </h4>

              {doc.formData && Object.keys(doc.formData).length > 0 ? (

                <ReadOnlyFields
                  data={doc.formData}
                  order={INITIAL_FIELDS_ORDER}
                />

              ) : (
                <p className="text-slate-400 text-sm">
                  Initial documents not available
                </p>

              )}
              <ActionButtons
                onPdf={() =>
                  downloadRegistrationPDF(
                    doc.company?.name,
                    doc.formData
                  )
                }
                onWhatsApp={() =>
                  shareWhatsApp(
                    "Initial Documents",
                    doc,
                    doc.formData
                  )
                }
                onEmail={() =>
                  shareEmail(
                    "Initial Documents",
                    doc,
                    doc.formData
                  )
                }
              />

              {/* FINAL DOCUMENTS (if exists) */}
              {doc.finalFormData && Object.keys(doc.finalFormData).length > 0 ? (
                <>
                  <h4 className="text-sm font-semibold text-green-400 mt-4 mb-2">
                    Final Documents
                  </h4>

                  <ReadOnlyFields
                    data={{
                      Name: doc.formData?.["Full Name (As Per Aadhaar)"],
                      "Consultancy Name": doc.company?.name,
                      "Employee ID": doc.finalFormData.employeeId,
                      "Date of Joining": doc.formData?.["Joining Date"],
                      "Resignation Date": doc.finalFormData.resignationDate,
                      "Relieving Date": doc.finalFormData.relievingDate,
                      "Experience Letter Received Date":
                        doc.finalFormData.experienceLetterDate,
                    }}
                    order={FINAL_FIELDS_ORDER}
                  />
                </>
              ) : (
                <p className="text-slate-400 text-sm">
                  Final documents not submitted
                </p>
              )}
              <ActionButtons
                onPdf={() =>
                  downloadFinalPDF(
                    doc.company?.name,
                    doc.formData,
                    doc.finalFormData
                  )
                }
                onWhatsApp={() =>
                  shareWhatsApp("Final Documents", doc, {
                    ...doc.formData,
                    ...doc.finalFormData,
                  })
                }
                onEmail={() =>
                  shareEmail("Final Documents", doc, {
                    ...doc.formData,
                    ...doc.finalFormData,
                  })
                }
              />

            </ExpandableSection>
          ))}
        </div>
      )}

      {/* ================= TIMELINE + STATUS ================= */}
      <div className="grid md:grid-cols-2 gap-4">
        <DocumentTimeline doc={myDocument} />

        <StatusCard
          title="Initial Documents"
          appliedAt={myDocument.initialAppliedAt || myDocument.createdAt}
          receivedAt={myDocument.initialApprovedAt}
          approved={initialApproved}
        />

        {finalSubmitted && (
          <StatusCard
            title="Final Documents"
            appliedAt={myDocument.finalAppliedAt}
            receivedAt={myDocument.finalApprovedAt}
            approved={myDocument.finalApproved}
          />
        )}
      </div>

      {/* ================= ACTION BUTTONS ================= */}
      <div className="flex gap-4 flex-wrap">

        {/* SUBMIT FINAL */}
        {initialApproved &&
          myDocument?.status === "ACTIVE" &&
          Object.keys(myDocument.finalFormData || {}).length === 0 && (
            <button
              onClick={() => setShowFinalForm(true)}
              className="bg-cyan-600 px-6 py-3 rounded-xl font-semibold"
            >
              Submit Final Documents
            </button>
          )}

        {/* REQUEST NEW COMPANY */}
        {showRequestNewCompany && (
          <button
            onClick={() => setShowResetModal(true)}
            className="bg-red-600 px-6 py-3 rounded-xl font-semibold"
          >
            Request New Company
          </button>
        )}

      </div>
      {showResetModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center">
          <div className="bg-slate-900 w-full max-w-md rounded-2xl p-6 border border-slate-700">
            <h3 className="text-xl font-bold text-cyan-400 mb-4">
              Request New Company
            </h3>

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
                onClick={() => setShowResetModal(false)}
                className="bg-red-600 px-5 py-2 rounded"
                disabled={submittingReset}
              >
                Cancel
              </button>

              <button
                disabled={!resetReasonType || submittingReset}
                onClick={async () => {
                  try {
                    setSubmittingReset(true);
                    await API.post(
                      `/documents/${myDocument._id}/request-reset`,
                      {
                        reasonType: resetReasonType,
                        reason: resetReasonNote,
                      }
                    );
                    setShowResetModal(false);
                    setResetReasonType("");
                    setResetReasonNote("");
                    loadMyDocument();
                  } finally {
                    setSubmittingReset(false);
                  }
                }}
                className={`px-5 py-2 rounded font-semibold ${!resetReasonType
                  ? "bg-slate-600 cursor-not-allowed"
                  : "bg-green-600 hover:bg-red-500"
                  }`}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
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
          : "Your final documents were rejected. Please submit final documents again."}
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
      {order.map(k => (
        <div key={k} className="bg-slate-900 p-3 rounded">
          <div className="text-xs text-slate-400">{k}</div>
          <div className="text-white">{data?.[k] || "-"}</div>
        </div>
      ))}
    </div>
  );
}

/* ================= ACTION BUTTONS ================= */

function ActionButtons({ onPdf, onWhatsApp, onEmail }) {
  return (
    <div className="flex gap-3 mt-4 flex-wrap">
      <button onClick={onPdf} className="bg-indigo-600 px-4 py-2 rounded">
        Download PDF
      </button>
      <button onClick={onWhatsApp} className="bg-green-600 px-4 py-2 rounded">
        WhatsApp
      </button>
      <button onClick={onEmail} className="bg-blue-600 px-4 py-2 rounded">
        Email
      </button>
    </div>
  );
}



/* ================= SHARE HELPERS ================= */

function formatShareText(title, doc, data) {
  let t = `${title}\n\nStudent: ${doc.student?.name}\nCompany: ${doc.company?.name}\n\n`;
  Object.entries(data || {}).forEach(([k, v]) => (t += `${k}: ${v}\n`));
  return t;
}

function shareWhatsApp(title, doc, data) {
  window.open(
    `https://wa.me/?text=${encodeURIComponent(
      formatShareText(title, doc, data)
    )}`,
    "_blank"
  );
}

function shareEmail(title, doc, data) {
  window.location.href = `mailto:?subject=${encodeURIComponent(
    title
  )}&body=${encodeURIComponent(formatShareText(title, doc, data))}`;
}
