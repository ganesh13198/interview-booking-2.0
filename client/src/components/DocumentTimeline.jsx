import React from "react";

/* ================= TIMELINE ITEM ================= */

function TimelineItem({
  label,
  subLabel,
  date,
  danger = false,
  warning = false,
  success = false,
}) {
  return (
    <div className="flex gap-3 items-start">
      <div
        className={`w-3 h-3 rounded-full mt-1
          ${
            danger
              ? "bg-red-500"
              : warning
              ? "bg-yellow-400"
              : success
              ? "bg-green-500"
              : "bg-cyan-400"
          }
        `}
      />
      <div>
        <p className="text-sm font-semibold text-slate-200">{label}</p>

        {subLabel && (
          <p className="text-xs text-slate-300 mt-0.5">
            {subLabel}
          </p>
        )}

        {date && (
          <p className="text-xs text-slate-400 mt-0.5">
            {new Date(date).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  );
}

/* ================= MAIN TIMELINE ================= */

export default function DocumentTimeline({ doc }) {
  if (!doc) return null;

  return (
    <div className="space-y-4 border-l-2 border-slate-600 pl-4">

      {/* 🟡 Company Selected */}
      <TimelineItem
        label="🟡 Company Selected"
        date={doc.createdAt}
      />

      {/* 🟡 Initial Submitted */}
      {doc.initialAppliedAt && (
        <TimelineItem
          label="🟡 Initial Documents Submitted"
          date={doc.initialAppliedAt}
        />
      )}

      {/* 🟢 Initial Approved */}
      {doc.initialApprovedAt && (
        <TimelineItem
          label="🟢 Initial Documents Approved"
          date={doc.initialApprovedAt}
          success
        />
      )}

      {/* ❌ Initial Rejected by Admin */}
      {doc.cancelledStage === "INITIAL" && doc.cancelledAt && (
        <TimelineItem
          label="❌ Initial Documents Rejected by Admin"
          date={doc.cancelledAt}
          danger
        />
      )}

      {/* 🟠 RESET REQUESTED BY STUDENT */}
      {doc.status === "RESET_REQUESTED" && (
        <TimelineItem
          label={`🟠 Reset Requested by Student (${doc.resetReasonType})`}
          subLabel={doc.resetNote}
          date={doc.updatedAt}
          warning
        />
      )}

      {/* ❌ RESET REJECTED BY ADMIN */}
      {doc.resetRejectedReason && doc.resetRejectedAt && (
        <TimelineItem
          label="❌ Reset Request Rejected by Admin"
          subLabel={doc.resetRejectedReason}
          date={doc.resetRejectedAt}
          danger
        />
      )}

      {/* 🔓 RESET APPROVED BY ADMIN */}
      {doc.status === "RESET" && doc.resetAt && (
        <TimelineItem
          label={`🔓 Reset Approved (${doc.resetReasonType})`}
          subLabel={doc.resetNote}
          date={doc.resetAt}
          success
        />
      )}

      {/* 🟡 Final Submitted */}
      {doc.finalAppliedAt && (
        <TimelineItem
          label="🟡 Final Documents Submitted"
          date={doc.finalAppliedAt}
        />
      )}

      {/* 🟢 Final Approved */}
      {doc.finalApprovedAt && (
        <TimelineItem
          label="🟢 Final Documents Approved"
          date={doc.finalApprovedAt}
          success
        />
      )}

      {/* ❌ Final Rejected by Admin */}
      {doc.cancelledStage === "FINAL" && doc.cancelledAt && (
        <TimelineItem
          label="❌ Final Documents Rejected by Admin"
          date={doc.cancelledAt}
          danger
        />
      )}

    </div>
  );
}
