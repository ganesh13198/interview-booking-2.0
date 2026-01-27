import { useDocuments } from "../../context/DocumentContext";
import { useCompany } from "../../context/CompanyContext";
import { useState, useEffect } from "react";
import CompanyDetails from "./CompanyDetails";
import CompanyRegistration from "../Documentation/CompanyRegistration";
import InternshipRegistration from "../Documentation/InternshipRegistration";

export default function CompanyList() {
  const {
    companies,
    selectTempCompany,
    loadCompanies,
    tempCompany,
  } = useCompany();
  const { myDocument, history } = useDocuments();

  // 🔥 CRITICAL FIX: RESET document should NOT override ACTIVE document
  // If myDocument is ACTIVE, ignore any RESET in history
  const hasActiveDocument = myDocument?.status === "ACTIVE";

  // Find reset document ONLY if no active document
  const resetDocument = !hasActiveDocument
    ? (myDocument?.status === "RESET"
      ? myDocument
      : history.find(d => d.status === "RESET"))
    : null;

  const hasResetApproved = !!resetDocument;
  const resetTargetCompanyType = resetDocument?.resetTargetCompanyType;

  // Debug logging
  useEffect(() => {
    console.log("RESET DOCUMENT ANALYSIS:", {
      myDocumentId: myDocument?._id,
      myDocumentStatus: myDocument?.status,
      hasActiveDocument,
      resetDocumentId: resetDocument?._id,
      resetDocumentStatus: resetDocument?.status,
      resetTargetCompanyType,
      hasResetApproved,
      historyCount: history.length,
    });
  }, [myDocument, history, resetDocument, hasResetApproved, resetTargetCompanyType, hasActiveDocument]);

  // 🔒 GLOBAL LOCK CONDITIONS
  const hasResetPending = myDocument?.status === "RESET_REQUESTED" ||
    history.some(d => d.status === "RESET_REQUESTED");

  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState(null);
  const [companyType, setCompanyType] = useState("");

  /* ================= LOAD COMPANIES BY TYPE ================= */
  useEffect(() => {
    if (!companyType) return;
    loadCompanies(companyType);
  }, [companyType]);

  const filteredCompanies = companies.filter(
    c => c.companyType === companyType
  );

  /* ================= LOCK STATE (CLEAN & FINAL) ================= */
  const usedCompanyIds = new Set(
    history
      ?.filter(d => d.company?._id)
      .map(d => String(d.company._id))
  );

  // ✅ CORRECT: Track which company TYPES are completed (TYPE-LEVEL LOCKING)
  const completedCompanyTypes = new Set();
  // ✅ CORRECT: Track which specific companies are completed (can't reuse same company)
  const completedCompanyIds = new Set();

  // First, collect ALL completed types from history
  history.forEach(d => {
    const type = d.companyTypeSnapshot || d.company?.companyType;
    const isCompleted = d.status === "COMPLETED" ||
      (type === "INTERNSHIP" && d.initialApproved) ||
      (type !== "INTERNSHIP" && d.finalApproved);

    if (isCompleted && type) {
      // Add to completed types (TYPE-LEVEL)
      completedCompanyTypes.add(type);

      // Add specific company ID (can't reuse same company)
      if (d.company?._id) {
        completedCompanyIds.add(String(d.company._id));
      }
    }
  });

  // ✅ CRITICAL FIX: Check if there are MULTIPLE completed documents of the same type
  // If we have a RESET document, but ALSO have a COMPLETED document of same type,
  // then the type should STAY LOCKED
  const hasOtherCompletedDocumentOfSameType = history.some(d => {
    const type = d.companyTypeSnapshot || d.company?.companyType;
    const isCompleted = d.status === "COMPLETED" ||
      (type === "INTERNSHIP" && d.initialApproved) ||
      (type !== "INTERNSHIP" && d.finalApproved);

    return isCompleted &&
      type === resetTargetCompanyType &&
      d._id !== resetDocument?._id; // Different document than the reset one
  });

  // Only remove from completed types if:
  // 1. Reset is approved for this type
  // 2. NO OTHER completed document exists of this type
  if (hasResetApproved && resetTargetCompanyType && !hasOtherCompletedDocumentOfSameType) {
    completedCompanyTypes.delete(resetTargetCompanyType);
    console.log("DEBUG: Removing", resetTargetCompanyType, "from completed types because of reset");
  } else if (hasResetApproved && resetTargetCompanyType && hasOtherCompletedDocumentOfSameType) {
    console.log("DEBUG: KEEPING", resetTargetCompanyType, "locked - another completed document exists");
  }

  // Check if there's ANY ACTIVE document (EXCLUDING RESET status)
  const hasActiveCycle = myDocument?.status === "ACTIVE";

  // ✅ FIXED: Should show reset banner only when:
  // 1. NO active document
  // 2. Has reset approved
  // 3. The reset target type exists
  // 4. NO OTHER completed document of that type exists (CRITICAL CONDITION)
  const shouldShowResetBanner =
    !hasActiveDocument &&
    hasResetApproved &&
    resetTargetCompanyType &&
    !hasOtherCompletedDocumentOfSameType; // ← This is the key fix

  // Debug logging
  console.log("DEBUG completedCompanyTypes:", Array.from(completedCompanyTypes));
  console.log("DEBUG completedCompanyIds:", Array.from(completedCompanyIds));
  console.log("DEBUG hasResetApproved:", hasResetApproved);
  console.log("DEBUG resetTargetCompanyType:", resetTargetCompanyType);
  console.log("DEBUG myDocument status:", myDocument?.status);
  console.log("DEBUG hasActiveDocument:", hasActiveDocument);
  console.log("DEBUG shouldShowResetBanner:", shouldShowResetBanner);
  console.log("DEBUG hasOtherCompletedDocumentOfSameType:", hasOtherCompletedDocumentOfSameType);

  /* ================= RENDER ================= */
  return (
    <div className="space-y-6 mt-6">
      {/* =====================================================
         ✅ COMPANY TYPE SELECT (ALWAYS VISIBLE)
      ===================================================== */}
      <div className="flex gap-3">
        <select
          value={companyType}
          onChange={e => setCompanyType(e.target.value)}
          className="bg-slate-800 border border-slate-700 px-4 py-2 rounded text-white"
        >
          <option value="" disabled>
            Select Company Type
          </option>
          <option value="WITH_PF">With-PF Companies</option>
          <option value="WITHOUT_PF">Without-PF Companies</option>
          <option value="INTERNSHIP">Internship Companies</option>
        </select>

        {/* Auto-select resetTargetCompanyType if reset approved */}
        {shouldShowResetBanner && !companyType && (
          <button
            onClick={() => setCompanyType(resetTargetCompanyType)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded font-medium"
          >
            View {resetTargetCompanyType.replace("_", " ")} Companies
          </button>
        )}
      </div>

      {/* 🛈 NO COMPANY TYPE SELECTED MESSAGE */}
      {!companyType && !showForm && (
        <div className="flex items-center justify-center">
          <div className="max-w-md w-full bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center shadow-lg">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-900/30">
              <span className="text-cyan-400 text-xl">🏢</span>
            </div>
            <h3 className="text-lg font-semibold text-white mb-1">
              Select Company Type
            </h3>
            <p className="text-sm text-slate-400">
              Please choose a company type from the dropdown above to view available companies.
            </p>
            {shouldShowResetBanner && (
              <div className="mt-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                <p className="text-blue-300 text-sm">
                  💡 <strong>Reset Approved!</strong> You should select{" "}
                  <span className="font-bold">{resetTargetCompanyType.replace("_", " ")}</span>{" "}
                  companies.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================
         📝 INITIAL REGISTRATION FORM
      ===================================================== */}
      {showForm && tempCompany && (
        tempCompany.companyType === "INTERNSHIP" ? (
          <InternshipRegistration
            onBack={() => setShowForm(false)}
            onSuccess={() => {
              setShowForm(false);
              // Reset company type selection after form success
              setCompanyType("");
            }}
          />
        ) : (
          <CompanyRegistration
            onBack={() => setShowForm(false)}
            onSuccess={() => {
              setShowForm(false);
              // Reset company type selection after form success
              setCompanyType("");
            }}
          />
        )
      )}

      {/* =====================================================
         🔴 RESET APPROVED BANNER (IMPROVED LOGIC)
         ⚠️ ONLY SHOW when NO ACTIVE DOCUMENT and RESET APPROVED
         ⚠️ AND when NO OTHER completed document of same type exists
      ===================================================== */}
      {!showForm && shouldShowResetBanner && (
        <div className="bg-blue-900/20 border border-blue-500 rounded-2xl p-6 text-center">
          <h3 className="text-xl font-bold text-blue-400 mb-2">
            Reset Approved!
          </h3>
          <p className="text-slate-300 mb-4">
            You can now select a new{" "}
            <span className="font-semibold text-blue-300">
              {resetTargetCompanyType.replace("_", " ")}
            </span>{" "}
            company. Please select "{resetTargetCompanyType.replace("_", " ")}"
            from the dropdown above to view available companies.
          </p>
          {companyType && companyType !== resetTargetCompanyType && (
            <div className="bg-yellow-900/20 border border-yellow-500 rounded-xl p-3 mt-3">
              <p className="text-yellow-300 text-sm">
                ⚠️ You're viewing "{companyType.replace("_", " ")}" companies.
                Switch to "{resetTargetCompanyType.replace("_", " ")}"
                to select a new company.
              </p>
            </div>
          )}
        </div>
      )}

      {/* =====================================================
         📋 COMPANY GRID (ALWAYS SHOW WHEN COMPANY TYPE SELECTED)
      ===================================================== */}
      {companyType && !showForm && (
        <CompanyGrid
          companies={filteredCompanies}
          usedCompanyIds={usedCompanyIds}
          completedCompanyIds={completedCompanyIds}
          completedCompanyTypes={completedCompanyTypes}
          currentCompanyType={myDocument?.company?.companyType}
          myDocument={myDocument}
          resetDocument={resetDocument}
          history={history}
          isGlobalSelectionLocked={hasActiveDocument || hasResetPending}
          onView={setView}
          onSelect={c => {
            selectTempCompany(c);
            setShowForm(true);
          }}
          hasActiveCycle={hasActiveCycle}
          hasResetApproved={hasResetApproved}
          resetTargetCompanyType={resetTargetCompanyType}
          hasActiveDocument={hasActiveDocument}
          shouldShowResetBanner={shouldShowResetBanner}
          hasOtherCompletedDocumentOfSameType={hasOtherCompletedDocumentOfSameType}
        />
      )}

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
   ♻️ COMPANY GRID (REUSED UI)
===================================================== */
function CompanyGrid({
  companies,
  usedCompanyIds,
  completedCompanyIds,
  completedCompanyTypes,
  currentCompanyType,
  myDocument,
  resetDocument,
  history,
  isGlobalSelectionLocked,
  onView,
  onSelect,
  hasActiveCycle,
  hasResetApproved,
  resetTargetCompanyType,
  hasActiveDocument,
  shouldShowResetBanner,
  hasOtherCompletedDocumentOfSameType,
}) {
  return (
    <div className="grid gap-5">
      {companies.map(c => {
        // Find document for this company
        const docForCompany =
          myDocument?.company?._id === c._id
            ? myDocument
            : history?.find(d => d.company?._id === c._id);

        // Check if this specific company is completed (can't reuse same company)
        const isSpecificCompanyCompleted = completedCompanyIds.has(String(c._id));
        // Check if this company TYPE is completed (TYPE-LEVEL locking)
        const isCompanyTypeCompleted = completedCompanyTypes.has(c.companyType);

        // ✅ CORRECTED BLOCKING LOGIC WITH TYPE-LEVEL LOCKING
        const isBlocked = (() => {
          // 🚫 PRIORITY 1: ACTIVE DOCUMENT (HIGHEST - blocks everything)
          if (hasActiveDocument) {
            console.log(`Blocked ${c.name}: Has active document (overrides reset)`);
            return true; // Active document blocks everything
          }

          // 🏆 PRIORITY 2: RESET APPROVED (only when NO active document)
          if (hasResetApproved && resetTargetCompanyType) {
            // When reset is approved, ONLY allow companies of resetTargetCompanyType
            if (c.companyType !== resetTargetCompanyType) {
              console.log(`Blocked ${c.name}: Not reset-approved type (${c.companyType} vs ${resetTargetCompanyType})`);
              return true; // Block non-reset types
            }

            // ✅ CRITICAL FIX: Check if another completed document of same type exists
            if (hasOtherCompletedDocumentOfSameType) {
              console.log(`Blocked ${c.name}: Another completed ${c.companyType} document exists`);
              return true; // Block because type should stay locked
            }

            // For reset-approved type, check if THIS SPECIFIC COMPANY is already completed
            // (Even with reset, can't select SAME company again)
            if (isSpecificCompanyCompleted) {
              console.log(`Blocked ${c.name}: Company already completed (even with reset)`);
              return true; // Block completed companies
            }

            // Reset-approved type, NEW company → ALLOWED
            console.log(`Allowed ${c.name}: Reset-approved type with NEW company`);
            return false;
          }

          // 🚫 PRIORITY 3: RESET REQUESTED
          if (myDocument?.status === "RESET_REQUESTED") {
            console.log(`Blocked ${c.name}: Reset requested (pending admin)`);
            return true; // Block everything while waiting
          }

          // ⛔ PRIORITY 4: NORMAL RULES
          // Only reach here if NO active, NO reset approved, NO reset requested

          // Rule 1: This specific company is completed
          if (isSpecificCompanyCompleted) {
            console.log(`Blocked ${c.name}: Company already completed`);
            return true;
          }

          // Rule 2: This company TYPE is completed (TYPE-LEVEL LOCKING)
          if (isCompanyTypeCompleted) {
            console.log(`Blocked ${c.name}: Company type completed (${c.companyType})`);
            return true;
          }

          console.log(`NOT BLOCKED: ${c.name} (${c.companyType})`);
          return false; // ✅ ALLOWED
        })();

        // Check if this company is of reset-approved type and not completed
        const isResetApprovedType = hasResetApproved &&
          resetTargetCompanyType === c.companyType &&
          !isSpecificCompanyCompleted &&
          !hasOtherCompletedDocumentOfSameType; // ← Added this condition

        return (
          <div
            key={c._id}
            className={`bg-slate-900 border ${isResetApprovedType && shouldShowResetBanner
              ? "border-blue-500/50"
              : "border-slate-700"
              } rounded-2xl p-6`}
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold flex items-center gap-2">
                  {c.name}
                  <span className="text-xs px-2 py-1 rounded bg-slate-700 text-cyan-300">
                    {c.companyType.replace("_", " ")}
                  </span>
                  {/* RESET APPROVED BADGE - only show when reset banner is visible AND company is of reset type */}
                  {isResetApprovedType && shouldShowResetBanner && (
                    <span className="text-xs px-2 py-1 rounded bg-blue-700/30 text-blue-300 border border-blue-500">
                      Reset Approved
                    </span>
                  )}
                </h3>
                <p className="text-sm text-slate-400">{c.location}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => onView(c)}
                  className="px-4 py-2 bg-slate-700 rounded hover:bg-slate-600 transition"
                >
                  View
                </button>

                {!isBlocked && (
                  <button
                    onClick={() => onSelect(c)}
                    className="px-5 py-2 rounded font-semibold bg-cyan-600 hover:bg-cyan-500 transition"
                  >
                    Select
                  </button>
                )}
                {isBlocked && (
                  <button
                    disabled
                    className="px-5 py-2 rounded font-semibold bg-slate-700 text-slate-400 cursor-not-allowed"
                    title={
                      hasActiveDocument
                        ? "You have an active document cycle"
                        : hasResetApproved && resetTargetCompanyType !== c.companyType
                          ? `Only ${resetTargetCompanyType.replace("_", " ")} companies are available after reset`
                          : myDocument?.status === "RESET_REQUESTED"
                            ? "Reset request pending admin approval"
                            : isSpecificCompanyCompleted
                              ? "You have already completed documents for this company"
                              : hasOtherCompletedDocumentOfSameType && c.companyType === resetTargetCompanyType
                                ? "Another completed document exists for this company type"
                                : "Company type is locked. Request unlock from admin."
                    }
                  >
                    Select
                  </button>
                )}
              </div>
            </div>

            {/* BLOCK REASON MESSAGE */}
            {isBlocked && (
              <div className="mt-3 p-2 bg-red-900/20 border border-red-500/30 rounded text-xs text-red-300">
                {hasActiveDocument ? (
                  "⚠️ You have an active document cycle. Complete or reset it first."
                ) : hasResetApproved && resetTargetCompanyType !== c.companyType ? (
                  <>
                    ⚠️ Only{" "}
                    <span className="font-semibold">
                      {resetTargetCompanyType.replace("_", " ")}
                    </span>{" "}
                    companies are available after reset approval
                  </>
                ) : myDocument?.status === "RESET_REQUESTED" ? (
                  "⚠️ Reset request pending admin approval"
                ) : isSpecificCompanyCompleted ? (
                  "⚠️ You have already completed documents for this company"
                ) : hasOtherCompletedDocumentOfSameType && c.companyType === resetTargetCompanyType ? (
                  "⚠️ Another completed document exists for this company type"
                ) : (
                  "⚠️ Company type is locked. Request unlock from admin."
                )}
              </div>
            )}
            {/* COMPANY DOCUMENT STATUS MESSAGE */}
            {docForCompany && !isBlocked && (
              <>
                {Object.keys(docForCompany.formData || {}).length > 0 &&
                  !docForCompany.initialApproved && (
                    <p className="text-xs text-yellow-400 mt-3">
                      Initial documents submitted for this company. Waiting for admin approval.
                    </p>
                  )}

                {docForCompany.initialApproved &&
                  Object.keys(docForCompany.finalFormData || {}).length === 0 && (
                    <p className="text-xs text-cyan-400 mt-3">
                      You have received initial documents from this company.
                    </p>
                  )}

                {Object.keys(docForCompany.finalFormData || {}).length > 0 &&
                  !docForCompany.finalApproved && (
                    <p className="text-xs text-blue-400 mt-3">
                      Initial documents received and final documents submitted.
                      Waiting for admin approval.
                    </p>
                  )}

                {(
                  (docForCompany.company?.companyType === "INTERNSHIP" &&
                    docForCompany.initialApproved) ||
                  (docForCompany.company?.companyType !== "INTERNSHIP" &&
                    docForCompany.finalApproved)
                ) && (
                    <p className="text-xs text-green-400 mt-3">
                      {docForCompany.company?.companyType === "INTERNSHIP"
                        ? "You have completed internship documents for this company."
                        : "You have taken initial and final documents from this company."
                      }
                    </p>
                  )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}