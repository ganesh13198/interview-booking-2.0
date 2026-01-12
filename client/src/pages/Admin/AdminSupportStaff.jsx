import { useEffect, useState } from "react";
import API from "../../services/api";
import { Users, UserPlus, Trash2 } from "lucide-react";

/* ================= POPUP MODAL ================= */
function InfoPopup({ show, message, onClose }) {
  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md
                 flex items-center justify-center animate-fadeIn"
    >
      <div
        className="bg-slate-900 border border-cyan-400/40
                   rounded-2xl p-6 w-80 text-center shadow-lg
                   animate-scaleIn"
      >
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
export default function AdminSupportStaff() {
  /* -------- POPUP STATE -------- */
  const [popup, setPopup] = useState({ show: false, message: "" });
  const showPopup = (msg) => setPopup({ show: true, message: msg });

  /* -------- DATA STATE -------- */
  const [list, setList] = useState([]);
  const [name, setName] = useState("");

  async function load() {
    const res = await API.get("/support-staff");
    setList(res.data);
  }

  useEffect(() => {
    load();
  }, []);

  /* -------- ADD STAFF -------- */
  async function add() {
    if (!name.trim()) return;

    try {
      await API.post("/support-staff", { name: name.trim() });
      setName("");
      load();
    } catch (err) {
      if (err.response?.status === 409) {
        showPopup("Support staff already exists");
      } else {
        showPopup("Failed to add support staff");
      }
    }
  }

  /* -------- REMOVE STAFF -------- */
  async function remove(n) {
    await API.delete(`/support-staff/${n}`);
    load();
  }

  return (
    <>
      {/* POPUP */}
      <InfoPopup
        show={popup.show}
        message={popup.message}
        onClose={() => setPopup({ show: false, message: "" })}
      />

      <div className="max-w-xl space-y-6">

        {/* HEADER */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
            <Users size={22} />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-cyan-300">
              Support Staff
            </h2>
            <p className="text-xs text-slate-400">
              Manage coordinators & helpers
            </p>
          </div>
        </div>

        {/* ADD STAFF */}
        <div className="p-4 bg-slate-800 rounded-xl border border-slate-700">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <UserPlus
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter staff name"
                className="w-full pl-10 pr-3 py-2 rounded-lg
                           bg-slate-700 text-slate-200
                           placeholder-slate-400
                           focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
            </div>

            <button
              onClick={add}
              disabled={!name.trim()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg
                         bg-green-600 hover:bg-green-500
                         disabled:bg-slate-600 disabled:cursor-not-allowed
                         text-white font-semibold transition"
            >
              <UserPlus size={16} />
              Add
            </button>
          </div>
        </div>

        {/* LIST */}
        <div className="space-y-2">
          {list.length === 0 && (
            <p className="text-center text-slate-400 text-sm py-4">
              No support staff added yet
            </p>
          )}

          {list.map(s => (
            <div
              key={s}
              className="flex items-center justify-between
                         bg-slate-800 border border-slate-700
                         rounded-lg px-4 py-3
                         hover:border-cyan-500/40 transition"
            >
              <span className="text-slate-200 font-medium normal-case">
                {s}
              </span>

              <button
                onClick={() => remove(s)}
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
        .animate-fadeIn {
          animation: fadeIn .25s ease-out;
        }
        .animate-scaleIn {
          animation: scaleIn .25s ease-out;
        }
      `}</style>
    </>
  );
}
