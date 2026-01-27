
import { useCompany } from "../../context/CompanyContext";
import { useDocuments } from "../../context/DocumentContext";
import { useState } from "react";
import { CheckCircle, AlertCircle } from "lucide-react";

/* ================= INPUT SANITIZERS ================= */

const lettersWithSpace = v => v.replace(/[^A-Za-z\s]/g, "");
const lettersWithHyphen = v => v.replace(/[^A-Za-z\s-]/g, "");
const digitsOnly = v => v.replace(/\D/g, "");
const addressSafe = v => v.replace(/[^A-Za-z0-9\s,./-]/g, "");

const properCaseName = v =>
  v
    .replace(/[^A-Za-z\s]/g, "")
    .replace(/\s+/g, " ")
    .trimStart()
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());

/* ================= INTERNSHIP FIELD CONFIG ================= */

const INTERNSHIP_FIELDS = [
  { label: "Full Name (As Per Aadhaar)", format: properCaseName, required: true },
  { label: "Father Name", format: properCaseName, required: true },
  { label: "Mother Name", format: properCaseName, required: true },

  { label: "Date Of Birth", type: "date", required: true },

  { label: "Offer Date", type: "date", required: true },
  { label: "Joining Date", type: "date", required: true },

  { label: "Joining Designation", format: lettersWithSpace, required: true },
  { label: "Current Designation", format: lettersWithSpace, required: true },

  { label: "Resignation Date", type: "date", required: true },
  { label: "Reliving Date (Last Working Day)", type: "date", required: true },

  { label: "Highest Education Qualification", format: lettersWithHyphen, required: true },
  { label: "Year of Pass", format: v => digitsOnly(v).slice(0, 4), required: true },

  { label: "Technology (Course Name)", format: lettersWithSpace, required: true },

  { label: "Gender", type: "select", options: ["Male", "Female", "Other"], required: true },
];

/* ================= MAIN COMPONENT ================= */

export default function InternshipRegistration({ onBack, onSuccess }) {
  const { tempCompany, clearTempCompany, selectCompany } = useCompany();
  const { submitDocument } = useDocuments();

  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!tempCompany) {
    return (
      <div className="p-6 text-center text-slate-400">
        Please select an internship company first
      </div>
    );
  }

  /* ================= HELPERS ================= */

  const update = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: "" }));
  };

  function validateForm() {
    const e = {};

    INTERNSHIP_FIELDS.forEach(f => {
      const value = form[f.label];
      if (f.required && !value) {
        e[f.label] = "This field is required";
      }
    });

    if (!form["Permanent Address (As Per Aadhaar)"]) {
      e["Permanent Address (As Per Aadhaar)"] = "Address is required";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function confirmSubmit() {
    try {
      setSubmitting(true);

      // STEP 1: Lock company (backend)
      await selectCompany(tempCompany._id);

      // STEP 2: Submit ONLY initial (internship has no final)
      await submitDocument({
        companyId: tempCompany._id,
        formData: form,
      });

      clearTempCompany();
      setConfirmOpen(false);
      onSuccess();
    } catch (err) {
      if (err.response?.data?.errors) {
        setErrors(err.response.data.errors);
      }
    } finally {
      setSubmitting(false);
    }
  }

  /* ================= UI ================= */

  return (
    <>
      <form
        onSubmit={e => {
          e.preventDefault();
          validateForm() && setConfirmOpen(true);
        }}
        className="bg-slate-900 p-6 rounded-2xl space-y-6"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-cyan-300">
            Internship Registration Form
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="bg-slate-700 px-4 py-2 rounded"
          >
            ← Back
          </button>
        </div>

        {/* Company Name */}
        <input
          disabled
          value={tempCompany.name}
          className="w-full p-2 bg-slate-700 rounded"
        />

        {/* Fields */}
        <div className="grid md:grid-cols-2 gap-4">
          {INTERNSHIP_FIELDS.map(f => (
            <InputField
              key={f.label}
              field={f}
              value={form[f.label] || ""}
              error={errors[f.label]}
              onChange={v => update(f.label, v)}
            />
          ))}
        </div>

        {/* Address */}
        <textarea
          rows={3}
          placeholder="Permanent Address (As Per Aadhaar)"
          value={form["Permanent Address (As Per Aadhaar)"] || ""}
          onChange={e =>
            update(
              "Permanent Address (As Per Aadhaar)",
              addressSafe(e.target.value)
            )
          }
          className={`w-full p-2 rounded bg-slate-800 border ${
            errors["Permanent Address (As Per Aadhaar)"]
              ? "border-red-500"
              : "border-slate-700"
          }`}
        />

        {errors["Permanent Address (As Per Aadhaar)"] && (
          <p className="text-red-400 text-sm flex gap-1 mt-1">
            <AlertCircle size={14} />
            {errors["Permanent Address (As Per Aadhaar)"]}
          </p>
        )}

        <button className="w-full bg-cyan-600 py-3 rounded font-semibold flex justify-center gap-2">
          <CheckCircle size={18} /> Review & Submit
        </button>
      </form>

      {/* ================= CONFIRM MODAL ================= */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center">
          <div className="bg-slate-900 p-6 rounded-xl max-w-4xl w-full">
            <h3 className="text-xl text-cyan-300 mb-4">
              Confirm Internship Submission
            </h3>

            <div className="grid md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto">
              {Object.entries(form).map(([k, v]) => (
                <div key={k} className="bg-slate-800 p-3 rounded">
                  <div className="text-xs text-slate-400">{k}</div>
                  <div className="text-white">{v}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmOpen(false)}
                className="bg-slate-600 px-4 py-2 rounded"
              >
                Edit
              </button>
              <button
                onClick={confirmSubmit}
                disabled={submitting}
                className="bg-green-600 px-4 py-2 rounded"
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

/* ================= INPUT FIELD ================= */

function InputField({ field, value, onChange, error }) {
  const { label, type = "text", options = [], format } = field;

  return (
    <div>
      <label className="text-sm text-slate-400">{label} *</label>

      {type === "select" ? (
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className={`w-full p-2 rounded bg-slate-800 border ${
            error ? "border-red-500" : "border-slate-700"
          }`}
        >
          <option value="">Select</option>
          {options.map(o => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          onChange={e =>
            onChange(format ? format(e.target.value) : e.target.value)
          }
          className={`w-full p-2 rounded bg-slate-800 border ${
            error ? "border-red-500" : "border-slate-700"
          }`}
        />
      )}

      {error && (
        <p className="text-red-400 text-sm flex gap-1 mt-1">
          <AlertCircle size={14} />
          {error}
        </p>
      )}
    </div>
  );
}
