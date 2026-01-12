import { useEffect, useState } from "react";
import API from "../../services/api";
import { Monitor, Cpu, Plus, Trash2 } from "lucide-react";

/* ================= POPUP MODAL ================= */
function InfoPopup({ show, message, onClose }) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md
                    flex items-center justify-center animate-fadeIn">
      <div className="bg-slate-900 border border-cyan-400/40
                      rounded-2xl p-6 w-80 text-center shadow-lg
                      animate-scaleIn">
        <div className="text-cyan-300 text-xl font-bold mb-3">
          ⚠️ Notice
        </div>

        <div className="text-slate-200 mb-5">
          {message}
        </div>

        <button
          onClick={onClose}
          className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500
                     rounded-xl text-white shadow"
        >
          OK
        </button>
      </div>
    </div>
  );
}

/* ================= MAIN COMPONENT ================= */
export default function AdminDesks() {
  /* ---------------- POPUP ---------------- */
  const [popup, setPopup] = useState({ show: false, message: "" });
  const showPopup = (msg) => setPopup({ show: true, message: msg });

  /* ---------------- DESKS ---------------- */
  const [desks, setDesks] = useState([]);
  const [deskName, setDeskName] = useState("");

  async function loadDesks() {
    const res = await API.get("/desks");
    setDesks(res.data);
  }

  async function addDesk() {
    if (!deskName.trim()) return;

    try {
      await API.post("/desks", { name: deskName.trim() });
      setDeskName("");
      loadDesks();
    } catch (err) {
      if (err.response?.status === 409) {
        showPopup("Desk already exists");
      } else {
        showPopup("Failed to add desk");
      }
    }
  }

  async function removeDesk(d) {
    await API.delete(`/desks/${d}`);
    loadDesks();
  }

  /* ---------------- TECHNOLOGIES ---------------- */
  const [technologies, setTechnologies] = useState([]);
  const [techName, setTechName] = useState("");

  async function loadTechnologies() {
    const res = await API.get("/technologies");
    setTechnologies(res.data);
  }

  async function addTechnology() {
    if (!techName.trim()) return;

    try {
      await API.post("/technologies", { name: techName.trim() });
      setTechName("");
      loadTechnologies();
    } catch (err) {
      if (err.response?.status === 409) {
        showPopup("Technology already exists");
      } else {
        showPopup("Failed to add technology");
      }
    }
  }

  async function removeTechnology(id) {
    await API.delete(`/technologies/${id}`);
    loadTechnologies();
  }

  /* ---------------- LOAD ALL ---------------- */
  useEffect(() => {
    loadDesks();
    loadTechnologies();
  }, []);

  return (
    <>
      {/* POPUP */}
      <InfoPopup
        show={popup.show}
        message={popup.message}
        onClose={() => setPopup({ show: false, message: "" })}
      />

      <div className="max-w-3xl space-y-10">

        {/* ================= DESKS ================= */}
        <Section
          icon={<Monitor size={22} />}
          title="Systems / Desks"
          subtitle="Manage available systems"
        >
          <AddBar
            value={deskName}
            onChange={e => setDeskName(e.target.value.toUpperCase())}
            placeholder="Desk name (A, B, C...)"
            onAdd={addDesk}
            disabled={!deskName.trim()}
          />

          <ItemList
            items={desks}
            empty="No desks added yet"
            renderLabel={d => d}
            onRemove={removeDesk}
          />
        </Section>

        {/* ================= TECHNOLOGIES ================= */}
        <Section
          icon={<Cpu size={22} />}
          title="Technologies"
          subtitle="Manage technology stack"
        >
          <AddBar
            value={techName}
            onChange={e => setTechName(e.target.value)}
            placeholder="Technology name"
            onAdd={addTechnology}
            disabled={!techName.trim()}
          />

          <ItemList
            items={technologies}
            empty="No technologies added yet"
            renderLabel={t => t.name}
            onRemove={t => removeTechnology(t._id)}
          />
        </Section>
      </div>

      {/* ANIMATIONS */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0 }
          to { opacity: 1 }
        }
        @keyframes scaleIn {
          from { transform: scale(.7); opacity: 0 }
          to { transform: scale(1); opacity: 1 }
        }
        .animate-fadeIn { animation: fadeIn .25s ease-out; }
        .animate-scaleIn { animation: scaleIn .25s ease-out; }
      `}</style>
    </>
  );
}

/* ================= REUSABLE UI ================= */

function Section({ icon, title, subtitle, children }) {
  return (
    <div className="space-y-4 p-6 rounded-xl
                    bg-slate-800 border border-slate-700">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
          {icon}
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-cyan-300">
            {title}
          </h2>
          <p className="text-xs text-slate-400">
            {subtitle}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}

function AddBar({ value, onChange, placeholder, onAdd, disabled }) {
  return (
    <div className="flex gap-3">
      <input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="flex-1 px-4 py-2 rounded-lg
                   bg-slate-700 text-slate-200
                   placeholder-slate-400
                   focus:outline-none focus:ring-2 focus:ring-cyan-500"
      />
      <button
        onClick={onAdd}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 rounded-lg
                   bg-green-600 hover:bg-green-500
                   disabled:bg-slate-600 disabled:cursor-not-allowed
                   text-white font-semibold transition"
      >
        <Plus size={16} />
        Add
      </button>
    </div>
  );
}

function ItemList({ items, renderLabel, onRemove, empty }) {
  if (!items.length) {
    return (
      <p className="text-center text-slate-400 text-sm py-4">
        {empty}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {items.map(item => (
        <div
          key={typeof item === "string" ? item : item._id}
          className="flex items-center justify-between
                     bg-slate-900 border border-slate-700
                     rounded-lg px-4 py-3
                     hover:border-cyan-500/40 transition"
        >
          <span className="text-slate-200 font-medium normal-case">
            {renderLabel(item)}
          </span>

          <button
            onClick={() => onRemove(item)}
            className="flex items-center gap-1
                       text-red-400 hover:text-red-300
                       font-semibold text-sm transition"
          >
            <Trash2 size={16} />
            Remove
          </button>
        </div>
      ))}
    </div>
  );
}
