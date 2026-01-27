import { useCompany } from "../../context/CompanyContext";
import { useState } from "react";
import { CheckCircle, AlertCircle } from "lucide-react";
import { useDocuments } from "../../context/DocumentContext";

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
const addressSafe = v =>
  v.replace(/[^A-Za-z0-9\s,./-]/g, "");

const properCaseName = (v) =>
  v
    .replace(/[^A-Za-z\s]/g, "")        // letters + space only
    .replace(/\s+/g, " ")               // single space only
    .trimStart()                        // no leading space
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());


/* ================= FIELD CONFIG ================= */

const FIELD_LIST = [
  { label: "Full Name (As Per Aadhaar)", format: properCaseName, required: true },
  { label: "Father Name", format: properCaseName, required: true },
  { label: "Mother Name", format: properCaseName, required: true },

  { label: "PAN Number", format: alphaNumericUpper10, required: true, length: 10 },
  { label: "Date Of Birth", type: "date", required: true },

  { label: "UAN Number", format: v => digitsOnly(v).slice(0, 12), required: true, length: 12 },

  { label: "Offer Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },
  { label: "Joining Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },

  { label: "Joining CTC", format: decimalOnly, required: true },
  { label: "Joining Designation", format: lettersWithSpace, required: true },

  { label: "Recent Hike Date (Not Holiday or Saturday or Sunday)", type: "date", required: true},

  { label: "Current CTC", format: decimalOnly, required: true },
  { label: "Current Designation", format: lettersWithSpace, required: true },

  { label: "Resignation Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },
  { label: "Reliving or Last Working Day Date (Not Holiday or Saturday or Sunday)", type: "date", required: true },

  { label: "PF Required", type: "select", options: ["Yes", "No"], required: true },

  { label: "Highest Education Qualification", format: lettersWithHyphen, required: true },
  { label: "Year of Pass", format: v => digitsOnly(v).slice(0, 4), required: true, length: 4 },

  { label: "Technology (Course Name)", format: lettersWithSpace, required: true },

  { label: "Bank Name", format: lettersWithSpace, required: true },
  { label: "Bank Account Number", format: digitsOnly20, required: true },

  { label: "Bank Branch", format: lettersWithSpace, required: true },

  { label: "Bank IFSC Code", format: alphaNumericUpper, required: true },

  { label: "Gender", type: "select", options: ["Male", "Female", "Other"], required: true },
  { label: "Marriage Status", type: "select", options: ["Single", "Married"], required: true },
];

/* ================= MAIN ================= */

export default function CompanyRegistration({ onSuccess, onBack }) {
  const { tempCompany, clearTempCompany, selectCompany } = useCompany();
  const { submitDocument } = useDocuments();

  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!tempCompany) {
    return <div className="p-6 text-center text-slate-400">Select company first</div>;
  }

  const update = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(e => ({ ...e, [k]: "" }));
  };

  /* ================= FRONTEND VALIDATION ================= */

  function validateForm() {
    const e = {};

    FIELD_LIST.forEach(f => {
      const value = form[f.label];

      if (f.required && !value) {
        e[f.label] = "This field is required";
      }

      if (f.length && value?.length !== f.length) {
        e[f.label] = `Must be ${f.length} digits`;
      }
    });

    // PAN
    if (
      form["PAN Number"] &&
      !/^[A-Z0-9]{10}$/.test(form["PAN Number"])
    ) {
      e["PAN Number"] = "PAN must be 10 uppercase letters/numbers";
    }

    // UAN
    if (
      form["UAN Number"] &&
      !/^\d{12}$/.test(form["UAN Number"])
    ) {
      e["UAN Number"] = "UAN must be exactly 12 digits";
    }

    // Year of Pass
    if (
      form["Year of Pass"] &&
      !/^\d{4}$/.test(form["Year of Pass"])
    ) {
      e["Year of Pass"] = "Year must be 4 digits";
    }

    // Bank account digits only
    if (
      form["Bank Account Number"] &&
      !/^\d+$/.test(form["Bank Account Number"])
    ) {
      e["Bank Account Number"] = "Digits only";
    }

    // Address
    if (!form["Permanent Address (As Per Aadhaar)"]) {
      e["Permanent Address (As Per Aadhaar)"] = "Address is required";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (validateForm()) setConfirmOpen(true);
  }

  async function confirmSubmit() {
    try {
      setSubmitting(true);

      await selectCompany(tempCompany._id);

      // ✅ STEP 2: submit initial documents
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

  return (
    <>
      <form onSubmit={handleSubmit} className="bg-slate-900 p-6 rounded-2xl space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-cyan-300">
            Registration Form
          </h2>

          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 bg-slate-700 rounded-lg text-sm"
          >
            ← Back
          </button>
        </div>
        <input disabled value={tempCompany.name} className="w-full p-2 bg-slate-700 rounded" />

        <div className="grid md:grid-cols-2 gap-4">
          {FIELD_LIST.map(f => (
            <InputField
              key={f.label}
              field={f}
              value={form[f.label] || ""}
              error={errors[f.label]}
              onChange={v => update(f.label, v)}
            />
          ))}
        </div>

        {/* ADDRESS */}
        <textarea
          rows="3"
          placeholder="Permanent Address (As Per Aadhaar)"
          value={form["Permanent Address (As Per Aadhaar)"] || ""}
          onChange={e =>
            update("Permanent Address (As Per Aadhaar)", addressSafe(e.target.value))
          }
          className={`w-full p-2 rounded bg-slate-800 border ${errors["Permanent Address (As Per Aadhaar)"]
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

      {/* CONFIRM MODAL */}
      {confirmOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center">
          <div className="bg-slate-900 p-6 rounded-xl max-w-4xl w-full">
            <h3 className="text-xl text-cyan-300 mb-4">Confirm Submission</h3>

            <div className="grid md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto">
              {Object.entries(form).map(([k, v]) => (
                <div key={k} className="bg-slate-800 p-3 rounded">
                  <div className="text-xs text-slate-400">{k}</div>
                  <div className="text-white">{v}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setConfirmOpen(false)} className="bg-slate-600 px-4 py-2 rounded">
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
          className={`w-full p-2 rounded bg-slate-800 border ${error ? "border-red-500" : "border-slate-700"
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
          onChange={e => onChange(format ? format(e.target.value) : e.target.value)}
          className={`w-full p-2 rounded bg-slate-800 border ${error ? "border-red-500" : "border-slate-700"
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
