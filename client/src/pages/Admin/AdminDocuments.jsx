import { useEffect, useState } from "react";
import {
  FileText,
  CheckCircle,
} from "lucide-react";
import { useDocuments } from "../../context/DocumentContext";
import { getSocket } from "../../socket";
import { downloadRegistrationPDF, downloadFinalPDF, downloadInternshipPDF } from "../../utils/documentExport";
import API from "../../services/api";
import { useLocation, useNavigate } from "react-router-dom";


/* ================= INPUT SANITIZERS ================= */

const lettersWithSpace = v => v.replace(/[^A-Za-z\s]/g, "");
const lettersWithHyphen = v => v.replace(/[^A-Za-z\s-]/g, "");
const digitsOnly = v => v.replace(/\D/g, "");
const digitsOnly20 = v => v.replace(/\D/g, "").slice(0, 20);
const decimalOnly = v => v.replace(/[^0-9.]/g, "");
const alphaNumericUpper = v =>
  v.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
const alphaNumericUpper10 = v =>
  v.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 10);

const properCaseName = v =>
  v
    .replace(/[^A-Za-z\s]/g, "")
    .replace(/\s+/g, " ")
    .trimStart()
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());

const INTERNSHIP_INITIAL_FIELD_CONFIG = [
  { label: "Full Name (As Per Aadhaar)", key: "Full Name (As Per Aadhaar)", required: true },
  { label: "Father Name", key: "Father Name", required: true },
  { label: "Mother Name", key: "Mother Name", required: true },
  { label: "Date Of Birth", key: "Date Of Birth", type: "date", required: true },

  { label: "Offer Date", key: "Offer Date", type: "date", required: true },
  { label: "Joining Date", key: "Joining Date", type: "date", required: true },

  { label: "Joining Designation", key: "Joining Designation", required: true },
  { label: "Current Designation", key: "Current Designation", required: true },

  { label: "Resignation Date", key: "Resignation Date", type: "date", required: true },
  { label: "Reliving Date (Last Working Day)", key: "Reliving Date (Last Working Day)", type: "date", required: true },

  { label: "Highest Education Qualification", key: "Highest Education Qualification", required: true },
  { label: "Year of Pass", key: "Year of Pass", required: true },

  { label: "Technology (Course Name)", key: "Technology (Course Name)", required: true },
  { label: "Gender", key: "Gender", required: true },
];



/* ================= FIELD CONFIG ================= */

const INITIAL_FIELD_CONFIG = [
  { label: "Full Name (As Per Aadhaar)", key: "Full Name (As Per Aadhaar)", format: properCaseName, required: true },
  { label: "Father Name", key: "Father Name", format: properCaseName, required: true },
  { label: "Mother Name", key: "Mother Name", format: properCaseName, required: true },

  { label: "PAN Number", key: "PAN Number", format: alphaNumericUpper10, required: true, length: 10 },
  { label: "Date Of Birth", key: "Date Of Birth", type: "date", required: true },

  { label: "UAN Number", key: "UAN Number", format: v => digitsOnly(v).slice(0, 12), required: true, length: 12 },

  { label: "Permanent Address (As Per Aadhaar)", key: "Permanent Address (As Per Aadhaar)", required: true },

  { label: "Offer Date (Not Holiday or Saturday or Sunday)", key: "Offer Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },
  { label: "Joining Date (Not Holiday or Saturday or Sunday)", key: "Joining Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },

  { label: "Joining CTC", key: "Joining CTC", format: decimalOnly, required: true },
  { label: "Joining Designation", key: "Joining Designation", format: lettersWithSpace, required: true },

  { label: "Recent Hike Date (Not Holiday or Saturday or Sunday)", key: "Recent Hike Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },

  { label: "Current CTC", key: "Current CTC", format: decimalOnly, required: true },
  { label: "Current Designation", key: "Current Designation", format: lettersWithSpace, required: true },

  { label: "Resignation Date (Not Holiday or Saturday or Sunday)", key: "Resignation Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },
  { label: "Reliving or Last Working Day Date (Not Holiday or Saturday or Sunday)", key: "Reliving or Last Working Day Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },

  { label: "PF Required", key: "PF Required", required: true },

  { label: "Highest Education Qualification", key: "Highest Education Qualification", format: lettersWithHyphen, required: true },
  { label: "Year of Pass", key: "Year of Pass", format: v => digitsOnly(v).slice(0, 4), required: true, length: 4 },

  { label: "Technology (Course Name)", key: "Technology (Course Name)", format: lettersWithSpace, required: true },

  { label: "Bank Name", key: "Bank Name", format: lettersWithSpace, required: true },
  { label: "Bank Account Number", key: "Bank Account Number", format: digitsOnly20, required: true },

  { label: "Bank Branch", key: "Bank Branch", format: lettersWithSpace, required: true },
  { label: "Bank IFSC Code", key: "Bank IFSC Code", format: alphaNumericUpper, required: true },

  { label: "Gender", key: "Gender", required: true },
  { label: "Marriage Status", key: "Marriage Status", required: true },
];

/* ================= FINAL DERIVED FIELDS ================= */

const FINAL_FIELD_CONFIG = [
  { label: "Employee ID", key: "employeeId" },
  { label: "Resignation Date (Not Holiday or Saturday or Sunday)", key: "resignationDate", type: "date" },
  { label: "Relieving Date (Not Holiday or Saturday or Sunday)", key: "relievingDate", type: "date" },
  { label: "Experience Letter Received Date (Not Holiday or Saturday or Sunday)", key: "experienceLetterDate", type: "date" },
];

const FINAL_DERIVED_FIELDS = [
  { label: "Name", get: d => d.formData?.["Full Name (As Per Aadhaar)"] },
  { label: "Consultancy Name", get: d => d.company?.name },
  {
    label: "Date of Joining (Not Holiday or Saturday or Sunday)",
    get: d => d.formData?.["Joining Date (Not Holiday or Saturday or Sunday)"],
  },

  { label: "Employee ID", get: d => d.finalFormData?.employeeId },

  {
    label: "Resignation Date (Not Holiday or Saturday or Sunday)",
    get: d => d.finalFormData?.resignationDate,
  },
  {
    label: "Relieving Date (Not Holiday or Saturday or Sunday)",
    get: d => d.finalFormData?.relievingDate,
  },
  {
    label: "Experience Letter Received Date (Not Holiday or Saturday or Sunday)",
    get: d => d.finalFormData?.experienceLetterDate,
  },
];


/* ================= MAIN ================= */

export default function AdminDocuments() {
  const location = useLocation();
  const focusDocId = location.state?.docId;
  const focusType = location.state?.focus;
  const navigate = useNavigate();

  const { adminDocs, loadAdminDocs } = useDocuments();
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [companyTypeFilter, setCompanyTypeFilter] = useState("ALL");



  // 🔔 ADMIN ACTION COUNTERS
  const pendingInitial = adminDocs.filter(
    d => d.initialAppliedAt && !d.initialApproved
  );

  const pendingFinal = adminDocs.filter(
    d =>
      d.company?.companyType !== "INTERNSHIP" &&
      Object.keys(d.finalFormData || {}).length > 0 &&
      !d.finalApproved
  );

  const resetRequests = adminDocs.filter(
    d => d.status === "RESET_REQUESTED"
  );

  const filteredDocs = adminDocs.filter(doc => {
    const studentName = doc.student?.name?.toLowerCase() || "";
    const companyName = doc.company?.name?.toLowerCase() || "";
    const q = search.toLowerCase();

    // 🔍 search filter
    if (!studentName.includes(q) && !companyName.includes(q)) return false;

    // 🏢 company type filter ✅ FIXED
    if (
      companyTypeFilter !== "ALL" &&
      doc.company?.companyType !== companyTypeFilter
    ) {
      return false;
    }

    // 📌 existing focus filters
    if (focusType === "initial") {
      return doc.initialAppliedAt && !doc.initialApproved;
    }

    if (focusType === "final") {
      return (
        doc.company?.companyType !== "INTERNSHIP" &&
        Object.keys(doc.finalFormData || {}).length > 0 &&
        !doc.finalApproved
      );
    }

    if (focusType === "reset") {
      return doc.status === "RESET_REQUESTED";
    }

    return true;
  });


  // 📄 PAGINATION
  const totalPages = Math.ceil(filteredDocs.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const visibleDocs = filteredDocs.slice(
    startIndex,
    startIndex + pageSize
  );

  useEffect(() => {
    loadAdminDocs();

    const socket = getSocket();
    const handler = () => {
      loadAdminDocs(); // 👈 auto refresh admin table
    };

    socket.on("documents-updated", handler);

    return () => socket.off("documents-updated", handler);
  }, []);

  useEffect(() => {
    if (!focusDocId) return;

    const doc = adminDocs.find(d => d._id === focusDocId);
    if (!doc) return;

    setSelectedDoc(doc);

    setTimeout(() => {
      const row = document.getElementById(`doc-${focusDocId}`);
      row?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 200);
  }, [adminDocs, focusDocId]);



  if (!adminDocs.length) {
    return (
      <div className="text-center text-slate-400 mt-10">
        No documents submitted yet.
      </div>
    );
  }

  return (
    <>
      {/* ================= ACTION REQUIRED SUMMARY ================= */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <AdminAlertCard
          title="Initial Pending"
          count={pendingInitial.length}
          color="yellow"
        />
        <AdminAlertCard
          title="Final Pending"
          count={pendingFinal.length}
          color="blue"
        />
        <AdminAlertCard
          title="Reset Requests"
          count={resetRequests.length}
          color="red"
        />
      </div>
      {/* 🔹 LIST TITLE (ADD THIS) */}
      <h2 className="text-xl font-bold text-cyan-400 mb-4">
        {focusType === "initial" && "Initial Documents Pending"}
        {focusType === "final" && "Final Documents Pending"}
        {focusType === "reset" && "Reset Requests Pending Approval"}
        {!focusType && "All Student Documents"}
      </h2>
      {/* 🔍 SEARCH */}
      <div className="mb-4 flex flex-col md:flex-row gap-3 max-w-3xl">
        {/* 🔍 SEARCH */}
        <input
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by student or company name..."
          className="
      w-full md:w-1/2 px-4 py-2 rounded-xl
      bg-slate-800 border border-slate-700
      text-white placeholder-slate-400
      focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />

        {/* 🏢 COMPANY TYPE DROPDOWN */}
        <select
          value={companyTypeFilter}
          onChange={e => {
            setCompanyTypeFilter(e.target.value);
            setPage(1);
          }}
          className="
      w-full md:w-1/3 px-4 py-2 rounded-xl
      bg-slate-800 border border-slate-700
      text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          <option value="WITH_PF">With-PF Company</option>
          <option value="WITHOUT_PF">Without-PF Company</option>
          <option value="INTERNSHIP">Internship Company</option>
        </select>
      </div>
      <div className="flex justify-between mb-2 text-sm text-slate-400">
        <span>
          Showing {startIndex + 1} –
          {Math.min(startIndex + pageSize, filteredDocs.length)} of{" "}
          <b className="text-cyan-400">{filteredDocs.length}</b> students
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-700">
        <table className="w-full border-collapse bg-slate-800">
          <thead className="bg-slate-700 text-slate-300 text-sm uppercase tracking-wide">
            <tr>
              <th className="p-4 text-center w-[5%]">S.No</th>
              <th className="p-4 text-left w-[25%]">Student</th>
              <th className="p-4 text-left w-[35%]">
                Company <span className="text-xs text-slate-400">(Type)</span>
              </th>
              <th className="p-4 text-center w-[15%]">Initial</th>
              <th className="p-4 text-center w-[15%]">Final</th>

              {focusType === "reset" && (
                <th className="p-4 text-center w-[10%]">Action</th>
              )}
            </tr>
          </thead>
          <tbody>
            {/* 🔍 NO RESULTS MESSAGE */}
            {filteredDocs.length === 0 && (
              <tr>
                <td colSpan={focusType === "reset" ? 6 : 5}
                  className="p-6 text-center text-slate-400">
                  No matching documents found
                </td>
              </tr>
            )}

            {/* 📋 DOCUMENT ROWS */}
            {visibleDocs.map((doc, idx) => {
              // ✅ STATUS FLAGS (CLEAR + CORRECT)
              const initialPending =
                doc.initialAppliedAt && !doc.initialApproved;

              const finalPending =
                Object.keys(doc.finalFormData || {}).length > 0 &&
                !doc.finalApproved;

              const resetPending =
                doc.status === "RESET_REQUESTED";

              return (
                <tr
                  id={`doc-${doc._id}`}
                  key={doc._id}
                  className={`border-t transition-all duration-300
                    ${doc._id === focusDocId
                      ? "ring-2 ring-cyan-400 bg-cyan-500/10"
                      : ""
                    }
                      ${resetPending
                      ? "bg-red-500/10 ring-2 ring-red-500 animate-[pulse_2s_ease-in-out_infinite]"
                      : initialPending
                        ? "bg-yellow-500/10 ring-2 ring-yellow-500 animate-[pulse_2s_ease-in-out_infinite]"
                        : finalPending
                          ? "bg-blue-500/10 ring-2 ring-blue-500 animate-[pulse_2s_ease-in-out_infinite]"
                          : "border-slate-700 hover:bg-slate-700/40"
                    }
                  `}
                >
                  {/* S.No */}
                  <td className="p-4 text-center text-slate-400 text-sm">
                    {startIndex + idx + 1}
                  </td>

                  {/* Student */}
                  <td className="p-4">
                    <button
                      onClick={() => {
                        if (doc.status === "RESET_REQUESTED") {
                          navigate(`/admin/documents/${doc._id}`);
                        } else {
                          setSelectedDoc(doc);
                        }
                      }}
                      className="text-cyan-400 font-semibold hover:underline block"
                    >
                      {doc.student?.name}
                    </button>
                    <div className="text-xs text-slate-400 mt-1">
                      {doc.student?.email}
                    </div>
                  </td>

                  {/* Company */}
                  <td className="p-4">
                    <div className="text-white font-medium">
                      {doc.company?.name}
                    </div>

                    {/* 🏢 Company Type Badge */}
                    <CompanyTypeBadge type={doc.company?.companyType} />
                  </td>
                  {/* Initial Status */}
                  <td className="p-4 text-center">
                    <StatusPill approved={doc.initialApproved} />
                  </td>

                  {/* Final Status */}
                  <td className="p-4 text-center">
                    {doc.company?.companyType === "INTERNSHIP" ? (
                      <span className="px-3 py-1 rounded-full text-xs bg-purple-600/20 text-purple-400 border border-purple-500/30">
                        Not Required
                      </span>
                    ) : Object.keys(doc.finalFormData || {}).length ? (
                      <StatusPill approved={doc.finalApproved} />
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs bg-slate-600 text-slate-300">
                        Not Submitted
                      </span>
                    )}
                  </td>
                  {/* Action */}
                  {focusType === "reset" && (
                    <td className="p-4 text-center">
                      {resetPending && (
                        <button
                          onClick={() => navigate(`/admin/documents/${doc._id}`)}
                          className="px-3 py-1 text-sm bg-red-600 rounded hover:bg-red-500 transition"
                        >
                          Review
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4 flex-wrap">
          <button
            onClick={() => page > 1 && setPage(page - 1)}
            className="px-4 py-2 bg-slate-700 rounded hover:bg-slate-600"
          >
            Prev
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-4 py-2 rounded ${page === i + 1
                ? "bg-cyan-600 text-white"
                : "bg-slate-700 text-slate-300"
                }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => page < totalPages && setPage(page + 1)}
            className="px-4 py-2 bg-slate-700 rounded hover:bg-slate-600"
          >
            Next
          </button>
        </div>
      )}

      {selectedDoc && (
        <StudentDocumentModal
          doc={selectedDoc}
          onClose={() => setSelectedDoc(null)}
        />
      )}
    </>
  );
}

/* ================= MODAL ================= */

function StudentDocumentModal({ doc, onClose }) {
  const { editInitialDoc, editFinalDoc, approveDoc } = useDocuments();

  const isInternship = doc.company?.companyType === "INTERNSHIP";

  const [initialData, setInitialData] = useState(doc.formData || {});
  const [finalData, setFinalData] = useState(doc.finalFormData || {});
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    if (doc.status === "RESET_REQUESTED") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [doc.status]);

  function validateFields(config, data) {
    const e = {};

    config.forEach(f => {
      const value = data[f.key];

      if (f.required && !value) {
        e[f.key] = "This field is required";
      }

      if (f.length && value?.length !== f.length) {
        e[f.key] = `Must be ${f.length} characters`;
      }
    });

    // PAN
    if (data["PAN Number"] && !/^[A-Z0-9]{10}$/.test(data["PAN Number"])) {
      e["PAN Number"] = "PAN must be 10 uppercase letters/numbers";
    }

    // UAN
    if (data["UAN Number"] && !/^\d{12}$/.test(data["UAN Number"])) {
      e["UAN Number"] = "UAN must be exactly 12 digits";
    }

    // Year of Pass
    if (data["Year of Pass"] && !/^\d{4}$/.test(data["Year of Pass"])) {
      e["Year of Pass"] = "Year must be 4 digits";
    }

    // Bank Account
    if (data["Bank Account Number"] && !/^\d+$/.test(data["Bank Account Number"])) {
      e["Bank Account Number"] = "Digits only";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleInitialAction(type) {
    const isInternship = doc.company?.companyType === "INTERNSHIP";

    const config = isInternship
      ? INTERNSHIP_INITIAL_FIELD_CONFIG
      : INITIAL_FIELD_CONFIG;

    const valid = validateFields(config, initialData);
    if (!valid) return;

    setConfirm(type);
  }


  function handleFinalAction(type) {
    const valid = validateFields(FINAL_FIELD_CONFIG, finalData);
    if (!valid) return;
    setConfirm(type);
  }

  async function executeConfirm() {
    // 🔴 CANCEL INITIAL
    if (confirm === "cancel-initial") {
      await API.delete(`/documents/${doc._id}/cancel-initial`);
      setConfirm(null);
      onClose();
      return;
    }

    // 🔴 CANCEL FINAL
    if (confirm === "cancel-final") {
      await API.delete(`/documents/${doc._id}/cancel-final`);
      setConfirm(null);
      onClose();
      return;
    }

    let valid = true;

    if (confirm === "save-initial" || confirm === "approve-initial") {
      const isInternship = doc.company?.companyType === "INTERNSHIP";

      valid = validateFields(
        isInternship
          ? INTERNSHIP_INITIAL_FIELD_CONFIG
          : INITIAL_FIELD_CONFIG,
        initialData
      );
    }

    if (confirm === "save-final" || confirm === "approve-final") {
      valid = validateFields(FINAL_FIELD_CONFIG, finalData);
    }

    /* ✅ ADD THIS BLOCK HERE */
    if (!valid) {
      toast.error("Please fix validation errors before continuing");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }


    if (confirm === "save-initial") await editInitialDoc(doc._id, initialData);
    if (confirm === "approve-initial") await approveDoc(doc._id, "initial");
    if (confirm === "save-final") await editFinalDoc(doc._id, finalData);
    if (confirm === "approve-final") await approveDoc(doc._id, "final");

    setConfirm(null);
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-50">
      <div className="bg-slate-900 p-6 rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">

        <h2 className="text-2xl font-bold text-cyan-400 mb-6">
          {doc.student?.name} — Documents
        </h2>

        <div
          className={`grid gap-4 mb-6 ${isInternship ? "md:grid-cols-2" : "md:grid-cols-4"
            }`}
        >
          <StatusBadge label="Initial Applied" value={doc.initialAppliedAt} />
          <StatusBadge label="Initial Approved" value={doc.initialApprovedAt} />

          {!isInternship && (
            <>
              <StatusBadge label="Final Applied" value={doc.finalAppliedAt} />
              <StatusBadge label="Final Approved" value={doc.finalApprovedAt} />
            </>
          )}
        </div>

        <Section
          title="Initial Documents"
          config={
            isInternship
              ? INTERNSHIP_INITIAL_FIELD_CONFIG
              : INITIAL_FIELD_CONFIG
          }
          data={initialData}
          disabled={doc.initialApproved}
          onChange={setInitialData}
          errors={errors}
        />


        <div className="flex gap-3 mb-6 flex-wrap">

          {/* 🟣 INTERNSHIP INITIAL */}
          {doc.company?.companyType === "INTERNSHIP" && (
            <button
              onClick={() =>
                downloadInternshipPDF(doc.company?.name, initialData)
              }
              className="bg-purple-600 px-5 py-2 rounded font-semibold"
            >
              Download Internship Documents
            </button>
          )}

          {/* 🔵 REGISTRATION INITIAL */}
          {doc.company?.companyType !== "INTERNSHIP" && (
            <button
              onClick={() =>
                downloadRegistrationPDF(doc.company?.name, initialData)
              }
              className="bg-indigo-600 px-5 py-2 rounded font-semibold"
            >
              Download Registration Documents
            </button>
          )}
        </div>

        {!doc.initialApproved && doc.status !== "RESET_REQUESTED" && (
          <>
            <ActionBar
              onSave={() => handleInitialAction("save-initial")}
              onApprove={() => handleInitialAction("approve-initial")}
            />

            {/* ❌ CANCEL INITIAL */}
            <button
              onClick={() => setConfirm("cancel-initial")}
              className="bg-red-700 px-4 py-2 rounded mb-6"
            >
              Cancel Initial
            </button>
          </>
        )}

        {doc.company?.companyType !== "INTERNSHIP" &&
          Object.keys(finalData).length > 0 && (
            <>
              <h3 className="text-lg font-semibold text-white mt-8 mb-3">
                Final Documents
              </h3>

              <div className="grid md:grid-cols-2 gap-4 mb-6">
                {FINAL_DERIVED_FIELDS.map(f => (
                  <ReadOnly key={f.label} label={f.label} value={f.get(doc)} />
                ))}
              </div>

              <Section title="Final Editable Fields" config={FINAL_FIELD_CONFIG} data={finalData} disabled={doc.finalApproved} onChange={setFinalData} errors={errors} />

              {doc.company?.companyType !== "INTERNSHIP" &&
  Object.keys(finalData).length > 0 && (
    <>
      <h3 className="text-lg font-semibold text-white mt-8 mb-3">
        Final Documents
      </h3>

      {/* READ-ONLY FINAL DATA */}
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {FINAL_DERIVED_FIELDS.map(f => (
          <ReadOnly
            key={f.label}
            label={f.label}
            value={f.get(doc)}
          />
        ))}
      </div>

      {/* 🟢 FINAL DOWNLOAD BUTTON */}
      <div className="mb-6">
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

              {!doc.finalApproved && (
                <>
                  <ActionBar
                    onSave={() => handleFinalAction("save-final")}
                    onApprove={() => handleFinalAction("approve-final")}
                  />

                  {/* ❌ CANCEL FINAL */}
                  <button
                    onClick={() => setConfirm("cancel-final")}
                    className="bg-red-700 px-4 py-2 rounded mb-6"
                  >
                    Cancel Final
                  </button>
                </>
              )}
            </>
          )}

        <button onClick={onClose} className="mt-6 bg-slate-700 px-6 py-2 rounded-lg">
          Close
        </button>

        {confirm && (
          <ConfirmModal
            type={confirm}
            onCancel={() => setConfirm(null)}
            onConfirm={executeConfirm}
          />
        )}
      </div>
    </div>
  );
}

/* ================= UI HELPERS ================= */

function StatusPill({ approved }) {
  return approved ? (
    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-600/20 text-green-400 border border-green-500/30">
      Approved
    </span>
  ) : (
    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-600/20 text-yellow-300 border border-yellow-500/30">
      Pending
    </span>
  );
}

function CompanyTypeBadge({ type }) {
  if (!type) return null;

  const map = {
    WITH_PF: {
      label: "With-PF",
      className: "bg-green-600/20 text-green-400 border border-green-500/30",
    },
    WITHOUT_PF: {
      label: "Without-PF",
      className: "bg-blue-600/20 text-blue-400 border border-blue-500/30",
    },
    INTERNSHIP: {
      label: "Internship",
      className: "bg-purple-600/20 text-purple-400 border border-purple-500/30",
    },
  };

  const cfg = map[type];
  if (!cfg) return null;

  return (
    <span
      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}


/* ================= ADMIN ALERT CARD ================= */

function AdminAlertCard({ title, count, color }) {
  if (!count) return null;

  const colors = {
    yellow: "border-yellow-500 bg-yellow-500/10 text-yellow-400",
    blue: "border-blue-500 bg-blue-500/10 text-blue-400",
    red: "border-red-500 bg-red-500/10 text-red-400",
  };

  return (
    <div className={`p-4 rounded-xl border ${colors[color]}`}>
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-2xl font-bold">{count}</p>
    </div>
  );
}

function StatusBadge({ label, value }) {
  const isApproved = label.toLowerCase().includes("approved");
  const isApplied = label.toLowerCase().includes("applied");

  const Icon = isApproved ? CheckCircle : FileText;
  const iconColor = isApproved ? "text-green-400" : "text-cyan-400";

  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-xl p-4 flex items-center gap-4 shadow-sm">
      <div className={`p-2 rounded-lg bg-slate-700/50 ${iconColor}`}>
        <Icon size={20} />
      </div>

      <div className="flex flex-col">
        <span className="text-xs text-slate-400">{label}</span>
        <span className="text-sm font-semibold text-white">
          {value ? new Date(value).toLocaleDateString() : "-"}
        </span>
      </div>
    </div>
  );
}

function Section({ title, config, data, disabled, onChange, errors = {} }) {
  return (
    <div className="mb-6">
      <h3 className="text-lg font-semibold text-white mb-3">{title}</h3>
      <div className="grid md:grid-cols-2 gap-4">
        {config.map(f => (
          <EditableField
            key={f.key}
            field={f}
            value={data[f.key]}
            error={errors[f.key]}
            disabled={disabled}
            onChange={v => onChange(p => ({ ...p, [f.key]: v }))}
          />
        ))}
      </div>
    </div>
  );
}

function EditableField({ field, value, disabled, onChange, error }) {
  return disabled ? (
    <ReadOnly label={field.label} value={value} />
  ) : (
    <div>
      <label className="text-xs text-slate-400 mb-1 block">
        {field.label} *
      </label>

      <input
        type={field.type || "text"}
        value={value || ""}
        onChange={e =>
          onChange(field.format ? field.format(e.target.value) : e.target.value)
        }
        className={`w-full bg-slate-800 border rounded p-2 ${error ? "border-red-500" : "border-slate-600"
          }`}
      />

      {error && (
        <p className="text-red-400 text-xs mt-1">{error}</p>
      )}
    </div>
  );
}


function ReadOnly({ label, value }) {
  return (
    <div className="bg-slate-800 p-3 rounded">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-white">{value || "-"}</div>
    </div>
  );
}

/* ================= ACTIONS ================= */

function ActionButtons({ onPdf }) {
  return (
    <div className="flex gap-3 mb-6">
      <button
        onClick={onPdf}
        className="bg-indigo-600 px-5 py-2 rounded font-semibold"
      >
        Download PDF
      </button>
    </div>
  );
}


function ActionBar({ onSave, onApprove }) {
  return (
    <div className="flex gap-3 mb-6">
      <button onClick={onSave} className="bg-blue-600 px-4 py-2 rounded">Save Changes</button>
      <button onClick={onApprove} className="bg-green-600 px-4 py-2 rounded">Approve</button>
    </div>
  );
}

function ConfirmModal({ type, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl animate-in fade-in zoom-in">

        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-700">
          <h3 className="text-lg font-semibold text-white">
            Confirm Action
          </h3>
          <p className="text-sm text-slate-400 mt-1">
            Please review before proceeding
          </p>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <div className="flex items-start gap-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
            <span className="text-yellow-400 text-xl">⚠</span>
            <p className="text-sm text-yellow-200 leading-relaxed">
              {type === "cancel-initial" &&
                "This will DELETE all initial documents and unlock the company."}

              {type === "cancel-final" &&
                "Final documents will be deleted. Initial data will remain. Student can resubmit final documents."}

              {(type === "approve-initial" || type === "approve-final") &&
                "Once approved, this action cannot be undone."}

              {(type === "save-initial" || type === "save-final") &&
                "Changes will be saved but not approved yet."}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 transition text-sm font-medium"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="px-5 py-2 rounded-lg bg-green-600 hover:bg-green-500 transition text-sm font-semibold shadow-md"
          >
            Confirm
          </button>
        </div>

      </div>
    </div>
  );
}
