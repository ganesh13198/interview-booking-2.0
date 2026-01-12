import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Search, Users, Trash2 } from "lucide-react";
import API from "../../services/api";
import { getSocket } from "../../socket";



const PAGE_SIZE = 5;

export default function CompanyDetailsAdmin() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // 🔥 RESET MODAL STATE (ONLY REQUIRED ADDITIONS)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetDocId, setResetDocId] = useState(null);
  const [loadingReset, setLoadingReset] = useState(false);
  const [resetReason, setResetReason] = useState("");
  const [resetReasonType, setResetReasonType] = useState("DOCUMENT_ERROR");

  async function load() {
  const res = await API.get(`/companies/${id}/details`);
  setData(res.data);
}

useEffect(() => {
  load(); // initial load
}, [id]);

useEffect(() => {
  const socket = getSocket();

  const handler = () => {
    load(); // realtime updates
  };

  socket.on("documents-updated", handler);
  return () => socket.off("documents-updated", handler);
}, [id]);


  const filterFn = s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase());

  const filteredCurrent = useMemo(
    () => data?.currentStudents.filter(filterFn) || [],
    [data, search]
  );

  const filteredPast = useMemo(
    () => data?.pastStudents.filter(filterFn) || [],
    [data, search]
  );

  const totalPages = Math.ceil(filteredPast.length / PAGE_SIZE);
  const paginatedPast = filteredPast.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  if (!data) return null;

  /* ================= RESET HANDLERS ================= */

  function openResetModal(documentId) {
    setResetDocId(documentId);
    setShowResetModal(true);
  }

  async function confirmReset() {
    try {
      setLoadingReset(true);
      await API.delete(`/documents/${resetDocId}/reset`, {
        data: {
          reasonType: resetReasonType,
          reason: resetReason,
        },
      });

      setShowResetModal(false);
      setResetDocId(null);
      setResetReason("");
      setResetReasonType("DOCUMENT_ERROR");

      await load();
    } finally {
      setLoadingReset(false);
    }
  }

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-cyan-300">
            {data.company.name}
          </h2>
          <p className="text-sm text-slate-400">
            Active Students:{" "}
            <span className="text-white font-semibold">
              {data.company.selectedCount}
            </span>{" "}
            / {data.company.maxStudents}
          </p>
        </div>

        <button
          onClick={() => navigate("/admin/companies")}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600"
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      {/* SEARCH */}
      <div className="relative max-w-md">
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search student by name or email"
          className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-800 border border-slate-700"
        />
      </div>

      {/* CURRENT STUDENTS */}
      <Section title="Pending" icon={<Users size={18} />}>
        {filteredCurrent.map(s => (
          <StudentRow
            key={s.documentId}
            student={s}
            badge="Current"
            onReset={() => openResetModal(s.documentId)}
            onClick={() => navigate(`/admin/documents/${s.documentId}`)}
          />
        ))}
      </Section>

      {/* PAST STUDENTS */}
      <Section title="Approved">
        {paginatedPast.map(s => (
          <StudentRow
            key={s.documentId}
            student={s}
            badge="Past"
            onReset={() => openResetModal(s.documentId)}
            onClick={() => navigate(`/admin/documents/${s.documentId}`)}
          />
        ))}
      </Section>

      {/* ================= RESET MODAL ================= */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center">
          <div className="bg-slate-900 rounded-2xl p-6 w-full max-w-md border border-slate-700 space-y-4">

            <h3 className="text-xl font-bold text-red-400">
              Reset Student?
            </h3>

            {/* 🔥 RESET TYPE */}
            <select
              value={resetReasonType}
              onChange={e => setResetReasonType(e.target.value)}
              className="w-full p-2 rounded bg-slate-800 border border-slate-700"
            >
              <option value="DOCUMENT_ERROR">Document Error</option>
              <option value="COMPANY_WITHDRAWN">Company Withdrawn</option>
              <option value="ADMIN_OVERRIDE">Admin Override</option>
            </select>

            {/* 🔥 RESET NOTE */}
            <textarea
              value={resetReason}
              onChange={e => setResetReason(e.target.value)}
              placeholder="Enter reset note (optional)"
              className="w-full p-2 rounded bg-slate-800 border border-slate-700"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 bg-slate-700 rounded"
              >
                Cancel
              </button>

              <button
                onClick={confirmReset}
                disabled={loadingReset}
                className="px-4 py-2 bg-red-600 rounded font-semibold"
              >
                {loadingReset ? "Resetting..." : "Confirm Reset"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= UI HELPERS ================= */

function Section({ title, children, icon }) {
  return (
    <div className="bg-slate-800 rounded-2xl p-5 border border-slate-700">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-cyan-300 mb-4">
        {icon}
        {title}
      </h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function StudentRow({ student, badge, onReset, onClick }) {
  return (
    <div
      onClick={onClick}
      className="p-4 bg-slate-700 rounded-xl flex justify-between items-center border border-slate-600 cursor-pointer hover:bg-slate-600 transition"
    >
      <div>
        <p className="font-semibold text-white">{student.name}</p>
        <p className="text-xs text-slate-400">{student.email}</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs px-3 py-1 rounded-full bg-slate-600/40">
          {badge}
        </span>

        <button
          onClick={e => {
            e.stopPropagation();
            onReset();
          }}
          className="text-xs px-3 py-1 bg-red-600 hover:bg-red-500 rounded flex items-center gap-1"
        >
          <Trash2 size={14} />
          Reset
        </button>
      </div>
    </div>
  );
}
