import { useDocuments } from "../../context/DocumentContext";
import { useCompany } from "../../context/CompanyContext";
import { useState } from "react";
import CompanyDetails from "./CompanyDetails";
import CompanyRegistration from "../Documentation/CompanyRegistration";

export default function CompanyList() {
  const { companies, selectTempCompany } = useCompany();
  const { myDocument, history } = useDocuments();

  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState(null);

  /* =====================================================
     🚫 BLOCKED COMPANIES (PAST COMPLETED / RESET)
     ===================================================== */
  const blockedCompanies = new Map(
    history?.map(d => [
      String(d.company?._id),
      {
        hasInitial: Object.keys(d.formData || {}).length > 0,
        hasFinal: Object.keys(d.finalFormData || {}).length > 0,
        status: d.status,
      },
    ])
  );

  /* =====================================================
     📝 INITIAL REGISTRATION FORM
     ⚠️ MUST BE ABSOLUTE TOP PRIORITY
     ===================================================== */
  if (showForm) {
    return (
      <CompanyRegistration
        onBack={() => setShowForm(false)}
        onSuccess={() => setShowForm(false)}
      />
    );
  }

  /* =====================================================
     🟡 RESET REQUESTED (WAIT STATE)
     ===================================================== */
  if (myDocument?.status === "RESET_REQUESTED") {
    return (
      <div className="mt-6 bg-yellow-900/20 border border-yellow-500 rounded-2xl p-6 text-center">
        <h3 className="text-xl font-bold text-yellow-400 mb-2">
          ⏳ Reset Request Pending
        </h3>
        <p className="text-slate-300">
          Waiting for admin approval.
        </p>
      </div>
    );
  }

  /* =====================================================
     🔴 RESET APPROVED → SELECT NEW COMPANY
     ===================================================== */
  if (myDocument?.status === "RESET") {
    return (
      <div className="space-y-6">
        <div className="mt-6 bg-red-900/20 border border-red-500 rounded-2xl p-6 text-center">
          <h3 className="text-xl font-bold text-red-400 mb-2">
            ⚠ Company Reset
          </h3>
          <p className="text-slate-300">
            Please select a different company to continue.
          </p>
        </div>

        <div className="grid gap-5">
          {companies.map(c => {
            const blockedInfo = blockedCompanies.get(String(c._id));
            const isBlocked = Boolean(blockedInfo);

            return (
              <div
                key={c._id}
                className="bg-slate-900 border border-slate-700 rounded-2xl p-6"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold">{c.name}</h3>
                    <p className="text-sm text-slate-400">{c.location}</p>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setView(c)}
                      className="px-4 py-2 bg-slate-700 rounded"
                    >
                      View
                    </button>

                    <button
                      disabled={isBlocked}
                      onClick={async () => {
                        if (isBlocked) return;

                        try {
                          selectTempCompany(c);       // frontend
                          setShowForm(true);          // open initial form
                        } catch (err) {
                          alert(err.response?.data?.msg || "Selection failed");
                        }
                      }}
                      className={`px-5 py-2 rounded font-semibold ${isBlocked
                          ? "bg-slate-600 cursor-not-allowed"
                          : "bg-cyan-600 hover:bg-cyan-500"
                        }`}
                    >
                      {isBlocked ? "Not Allowed" : "Select"}
                    </button>
                  </div>
                </div>

                {isBlocked && (
                  <p className="text-xs text-red-400 mt-3">
                    {blockedInfo.hasFinal
                      ? "Initial and final documents are already submitted for this company. Please choose another company."
                      : blockedInfo.hasInitial
                        ? "Initial documents are already submitted for this company. Please choose another company."
                        : "This company is not available for selection."}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {view && (
          <CompanyDetails
            company={view}
            onClose={() => setView(null)}
          />
        )}
      </div>
    );
  }

  /* =====================================================
   🔒 COMPLETED DOCUMENT (LOCKED UNTIL RESET)
   ===================================================== */
  if (myDocument?.status === "COMPLETED") {
    return (
      <div className="space-y-6">
        <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 text-center">
          <h3 className="text-2xl font-bold text-cyan-300 mb-2">
            Company Already Completed
          </h3>
          <p className="text-slate-400">
            You must request admin approval to select a new company.
          </p>
        </div>

        <div className="grid gap-4">
          {companies.map(c => (
            <div
              key={c._id}
              className="bg-slate-800 border border-slate-700 rounded-xl p-5 flex justify-between"
            >
              <div>
                <h3 className="font-semibold">{c.name}</h3>
                <p className="text-sm text-slate-400">{c.location}</p>
              </div>

              <button
                onClick={() => setView(c)}
                className="px-4 py-2 bg-slate-700 rounded"
              >
                View
              </button>
            </div>
          ))}
        </div>

        {view && (
          <CompanyDetails
            company={view}
            onClose={() => setView(null)}
          />
        )}
      </div>
    );
  }

  /* =====================================================
     🔒 ACTIVE DOCUMENT (LOCKED VIEW)
     ===================================================== */
  if (myDocument?.status === "ACTIVE") {
    return (
      <div className="space-y-6">
        <div className="mt-6 bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 text-center">
          <h3 className="text-2xl font-bold text-cyan-300 mb-2">
            Company Already Selected
          </h3>
          <p className="text-slate-400">
            Company selection is locked.
          </p>
        </div>

        <div className="grid gap-4">
          {companies.map(c => (
            <div
              key={c._id}
              className="bg-slate-800 border border-slate-700 rounded-xl p-5 flex justify-between"
            >
              <div>
                <h3 className="font-semibold">{c.name}</h3>
                <p className="text-sm text-slate-400">{c.location}</p>
              </div>

              <button
                onClick={() => setView(c)}
                className="px-4 py-2 bg-slate-700 rounded"
              >
                View
              </button>
            </div>
          ))}
        </div>

        {view && (
          <CompanyDetails
            company={view}
            onClose={() => setView(null)}
          />
        )}
      </div>
    );
  }



  /* =====================================================
     ✅ FIRST-TIME COMPANY SELECTION
     ===================================================== */
  return (
    <div className="grid gap-5">
      {companies.map(c => (
        <div
          key={c._id}
          className="bg-slate-900 border border-slate-700 rounded-2xl p-6 flex justify-between"
        >
          <div>
            <h3 className="font-bold">{c.name}</h3>
            <p className="text-sm text-slate-400">{c.location}</p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setView(c)}
              className="px-4 py-2 bg-slate-700 rounded"
            >
              View
            </button>

            <button
              onClick={async () => {
                try {
                  selectTempCompany(c);
                  setShowForm(true);
                } catch (err) {
                  alert(err.response?.data?.msg || "Company selection failed");
                }
              }}
              className="px-5 py-2 bg-cyan-600 rounded font-semibold"
            >
              Select
            </button>
          </div>
        </div>
      ))}

      {view && (
        <CompanyDetails
          company={view}
          onClose={() => setView(null)}
        />
      )}
    </div>
  );
}
