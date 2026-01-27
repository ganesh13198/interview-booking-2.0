import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { useDocuments } from "../../context/DocumentContext";


export default function CompanyFinalDocuments({ onBack }) {
  const { myDocument, submitFinalDocument } = useDocuments();

  // 🚫 Block final submission if document is not ACTIVE
if (myDocument?.status !== "ACTIVE") {
  return (
    <div className="bg-slate-900 p-8 rounded-2xl text-center text-red-400">
      Final documents cannot be submitted for this company.
    </div>
  );
}


  const [form, setForm] = useState({
    employeeId: "",
    resignationDate: "",
    relievingDate: "",
    experienceLetterDate: "",
  });

  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  

  /* ---------------- HELPERS ---------------- */

  function update(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(e => ({ ...e, [key]: "" })); // clear error on change
  }

  /* ---------------- VALIDATION ---------------- */

  function validate() {
    const e = {};

    if (!form.employeeId) e.employeeId = "Employee ID is required";
    if (!form.resignationDate) e.resignationDate = "Resignation Date is required";
    if (!form.relievingDate) e.relievingDate = "Relieving Date is required";
    if (!form.experienceLetterDate)
      e.experienceLetterDate = "Experience Letter Date is required";

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();

    // ❌ do not open confirm modal if validation fails
    if (!validate()) return;

    setConfirmOpen(true);
  }

  async function confirmSubmit() {
  try {
    setSubmitting(true);

    // ✅ ONLY submit final documents
    await submitFinalDocument({
      finalFormData: form,
    });

    setConfirmOpen(false);
    onBack();
  } catch (err) {
    alert(err.response?.data?.msg || "Failed to submit final documents");
  } finally {
    setSubmitting(false);
  }
}

  /* ---------------- AUTO READ FROM INITIAL DOC ---------------- */

  const name =
    myDocument?.formData?.["Full Name (As Per Aadhaar)"] || "-";

  const company =
    myDocument?.company?.name || "-";

  const doj =
    myDocument?.formData?.["Joining Date (Not Holiday or Saturday or Sunday)"] || "-";

  /* ---------------- UI ---------------- */

  return (
    <>
      {/* ================= FINAL FORM ================= */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-6 shadow-xl"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-cyan-300">
            Final Documents
          </h2>

          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 bg-slate-700 rounded-lg text-sm"
          >
            ← Back
          </button>
        </div>

        {/* READ-ONLY INFO */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ReadOnly label="Name" value={name} />
          <ReadOnly label="Consultancy Name" value={company} />
          <ReadOnly label="Date of Joining" value={doj} />
        </div>

        {/* EDITABLE FINAL FIELDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Employee ID"
            value={form.employeeId}
            error={errors.employeeId}
            onChange={v => update("employeeId", v)}
          />

          <Input
            label="Resignation Date (Not Holiday or Saturday or Sunday)"
            type="date"
            value={form.resignationDate}
            error={errors.resignationDate}
            onChange={v => update("resignationDate", v)}
          />

          <Input
            label="Relieving Date (Not Holiday or Saturday or Sunday)"
            type="date"
            value={form.relievingDate}
            error={errors.relievingDate}
            onChange={v => update("relievingDate", v)}
          />

          <Input
            label="Experience / Service Letter Received Date (Not Holiday or Saturday or Sunday)"
            type="date"
            value={form.experienceLetterDate}
            error={errors.experienceLetterDate}
            onChange={v => update("experienceLetterDate", v)}
          />
        </div>

        <button className="w-full py-3 bg-cyan-600 rounded-xl font-semibold">
          Review & Submit
        </button>
      </form>

      {/* ================= CONFIRM MODAL ================= */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-slate-900 rounded-2xl p-6 max-w-4xl w-full">
            <h3 className="text-xl font-bold text-cyan-300 mb-4">
              Review & Confirm Final Documents
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[45vh] overflow-y-auto">
              <Review label="Name" value={name} />
              <Review label="Consultancy Name" value={company} />
              <Review label="Date of Joining" value={doj} />

              <Review label="Employee ID" value={form.employeeId} />
              <Review label="Resignation Date" value={form.resignationDate} />
              <Review label="Relieving Date" value={form.relievingDate} />
              <Review
                label="Experience Letter Received Date"
                value={form.experienceLetterDate}
              />
            </div>

            <div className="mt-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-300 text-sm">
              ⚠ Once submitted, final documents cannot be edited.
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmOpen(false)}
                className="px-5 py-2 bg-slate-600 rounded-lg"
              >
                Edit
              </button>

              <button
                onClick={confirmSubmit}
                disabled={submitting}
                className="px-5 py-2 bg-green-600 rounded-lg font-semibold"
              >
                {submitting ? "Submitting..." : "Confirm & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ================= REUSABLE ================= */

function ReadOnly({ label, value }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-3">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-white">{value || "-"}</div>
    </div>
  );
}

function Input({ label, type = "text", value, onChange, error }) {
  return (
    <div>
      <label className="block text-sm text-slate-400 mb-1">
        {label} *
      </label>

      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`w-full bg-slate-800 border rounded-lg p-2 text-white ${
          error ? "border-red-500" : "border-slate-600"
        }`}
      />

      {error && (
        <p className="text-red-400 text-sm flex gap-1 mt-1">
          <AlertCircle size={14} />
          {error}
        </p>
      )}
    </div>
  );
}

function Review({ label, value }) {
  return (
    <div className="bg-slate-800 p-3 rounded-lg">
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-white">{value || "-"}</div>
    </div>
  );
}
