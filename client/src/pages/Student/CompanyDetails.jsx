import { useEffect } from "react";
import {
  Globe,
  MapPin,
  CalendarDays,
  Linkedin,
  X,
  Building2,
  CheckCircle,
  XCircle
} from "lucide-react";

export default function CompanyDetails({ company, onClose }) {
  if (!company) return null;

  // ESC to close
  useEffect(() => {
    const esc = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center
                 bg-black/70 backdrop-blur-md"
    >
      {/* CARD */}
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl
                   bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900
                   border border-cyan-500/20 shadow-2xl"
      >
        {/* CLOSE ICON */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full
                     hover:bg-slate-700 transition"
        >
          <X size={18} className="text-slate-400" />
        </button>

        {/* HEADER */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Building2 size={24} />
            </div>

            <div className="flex-1">
              <h2 className="text-2xl font-extrabold text-cyan-300">
                {company.name}
              </h2>
              <p className="text-xs text-slate-400">
                Company Overview
              </p>
            </div>

            <span
              className={`flex items-center gap-1 px-3 py-1 rounded-full
                text-xs font-semibold
                ${company.isActive
                  ? "bg-green-500/20 text-green-400"
                  : "bg-red-500/20 text-red-400"}
              `}
            >
              {company.isActive
                ? <CheckCircle size={14} />
                : <XCircle size={14} />
              }
              {company.isActive ? "Active" : "Disabled"}
            </span>
          </div>
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-4 text-sm">

          <InfoRow icon={<Globe size={16} />} label="Website">
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 underline break-all"
            >
              {company.website}
            </a>
          </InfoRow>

          {company.estd && (
            <InfoRow icon={<CalendarDays size={16} />} label="Registered">
              {company.estd}
            </InfoRow>
          )}

          <InfoRow icon={<MapPin size={16} />} label="Location">
            {company.location}
          </InfoRow>

          {company.linkedin && (
            <InfoRow icon={<Linkedin size={16} />} label="LinkedIn">
              <a
                href={company.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 underline"
              >
                View Profile
              </a>
            </InfoRow>
          )}
        </div>

        {/* FOOTER */}
        <div className="p-6 border-t border-slate-700">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl
                       bg-gradient-to-r from-red-600 to-red-500
                       hover:from-red-500 hover:to-red-400
                       text-white font-semibold
                       transition-all duration-200
                       shadow-lg hover:shadow-red-500/30"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- INFO ROW ---------- */
function InfoRow({ icon, label, children }) {
  return (
    <div className="flex items-start gap-4">
      <div className="p-2 rounded-lg bg-slate-800 text-cyan-400">
        {icon}
      </div>

      <div className="flex-1">
        <p className="text-xs text-slate-400">{label}</p>
        <div className="text-slate-200 font-medium break-words">
          {children}
        </div>
      </div>
    </div>
  );
}
