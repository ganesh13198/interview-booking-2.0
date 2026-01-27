import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronUp, ArrowLeft } from "lucide-react";
import API from "../../services/api";
import DocumentTimeline from "../../components/DocumentTimeline";
import {
  downloadFinalPDF,
  downloadRegistrationPDF, downloadInternshipPDF,
} from "../../utils/documentExport";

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

const FINAL_FIELDS_ORDER = [
  "Name",
  "Consultancy Name",
  "Employee ID",
  "Date of Joining (Not Holiday or Saturday or Sunday)",
  "Resignation Date (Not Holiday or Saturday or Sunday)",
  "Relieving Date (Not Holiday or Saturday or Sunday)",
  "Experience Letter Received Date (Not Holiday or Saturday or Sunday)",
];



/* ================= MAIN ================= */

export default function AdminStudentDocuments() {
  const { id } = useParams(); // documentId
  const navigate = useNavigate();

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openInitial, setOpenInitial] = useState(true);
  const [openFinal, setOpenFinal] = useState(true);
  const [processingReset, setProcessingReset] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");


  useEffect(() => {
    loadDocument();
  }, [id]);

  async function loadDocument() {
    setLoading(true);
    const res = await API.get(`/documents/admin/${id}`);
    setDoc(res.data);
    setLoading(false);
  }

  async function approveReset() {
    try {
      setProcessingReset(true);
      await API.delete(`/documents/${doc._id}/reset`, {
        data: {
          reasonType: doc.resetReasonType,
          reason: doc.resetReason,
        },
      });
      navigate(-1);
    } finally {
      setProcessingReset(false);
    }
  }


  if (loading) {
    return (
      <div className="bg-slate-800 p-8 rounded-xl text-center">
        Loading document...
      </div>
    );
  }

  if (!doc) return null;

  const isInternship = doc.company?.companyType === "INTERNSHIP";


  const finalSubmitted =
    doc.finalFormData && Object.keys(doc.finalFormData).length > 0;

  const finalViewData = finalSubmitted
    ? {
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
    }
    : null;



  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-cyan-300">
            {doc.student?.name}
          </h2>
          <p className="text-sm text-slate-400">
            {doc.student?.email} · {doc.company?.name}
          </p>
        </div>

        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-4 py-2 rounded bg-slate-700 hover:bg-slate-600"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      {/* TIMELINE */}
      <DocumentTimeline doc={doc} />

      {/* ================= RESET REQUEST ================= */}
      {doc.status === "RESET_REQUESTED" && (
        <div className="bg-yellow-900/20 border border-yellow-500 rounded-xl p-5">
          <h3 className="text-lg font-semibold text-yellow-400">
            New Company Unlock Request
          </h3>

          <p className="text-sm text-slate-300 mt-2">
            <strong>Reason:</strong> {doc.resetReasonType}
          </p>

          {doc.resetReason && (
            <p className="text-sm text-slate-400 mt-1">
              <strong>Note:</strong> {doc.resetReason}
            </p>
          )}

          <div className="flex gap-4 mt-4">
            <button
              onClick={approveReset}
              disabled={processingReset}
              className="bg-green-600 px-5 py-2 rounded font-semibold"
            >
              Unlock
            </button>

            <button
              onClick={() => setShowRejectModal(true)}
              disabled={processingReset}
              className="bg-red-700 px-5 py-2 rounded"
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {/* ================= INITIAL DOCUMENTS ================= */}
      <ExpandableSection
        title="Initial Documents"
        open={openInitial}
        toggle={() => setOpenInitial(v => !v)}
      >
        <ReadOnlyFields
          data={doc.formData}
          order={isInternship ? INTERNSHIP_FIELDS_ORDER : INITIAL_FIELDS_ORDER}
        />

        <ActionButtons
          onPdf={() =>
            isInternship
              ? downloadInternshipPDF(doc.company?.name, doc.formData)
              : downloadRegistrationPDF(doc.company?.name, doc.formData)
          }
        />

      </ExpandableSection>

      {/* ================= FINAL DOCUMENTS ================= */}
      {doc.company?.companyType !== "INTERNSHIP" && finalSubmitted && (
        <ExpandableSection
          title="Final Documents"
          open={openFinal}
          toggle={() => setOpenFinal(v => !v)}
        >
          <ReadOnlyFields
            data={finalViewData}
            order={FINAL_FIELDS_ORDER}
          />

          <ActionButtons
            onPdf={() =>
              downloadFinalPDF(
                doc.company?.name,
                doc.formData,
                doc.finalFormData
              )
            }
          />
        </ExpandableSection>
      )}
      {/* ================= REJECT RESET MODAL ================= */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center">
          <div
            className="
              bg-slate-900 border border-red-500/50 rounded-2xl p-6 w-full max-w-md
              shadow-[0_0_30px_rgba(239,68,68,0.4)]
              animate-in fade-in zoom-in duration-300
            "
          >
            <h3 className="text-xl font-bold text-red-400 mb-3">
              Reject Reason
            </h3>

            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why reset is rejected"
              className="w-full bg-slate-800 border border-red-500/30 rounded p-3 mb-4"
              rows={4}
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowRejectModal(false)}
                className="bg-slate-700 px-4 py-2 rounded"
              >
                Close
              </button>

              <button
                disabled={!rejectReason}
                onClick={async () => {
                  try {
                    setProcessingReset(true);
                    await API.post(`/documents/${doc._id}/reject-reset`, {
                      reason: rejectReason,
                    });
                    setShowRejectModal(false);
                    setRejectReason("");
                    navigate(-1);
                  } finally {
                    setProcessingReset(false);
                  }
                }}
                className="bg-green-600 px-4 py-2 rounded font-semibold"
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

/* ================= UI HELPERS ================= */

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


function ActionButtons({ onPdf }) {
  return (
    <div className="flex gap-3 mt-4">
      <button onClick={onPdf} className="bg-indigo-600 px-4 py-2 rounded">
        Download PDF
      </button>
    </div>
  );
}
