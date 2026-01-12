import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../services/api";
import CompanyDetails from "../Student/CompanyDetails";


export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [form, setForm] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadCompanies();
  }, []);

  // 🔍 SEARCH FILTER
  const filteredCompanies = companies.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  // 📄 PAGINATION
  const totalPages = Math.ceil(filteredCompanies.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const visibleCompanies = filteredCompanies.slice(
    startIndex,
    startIndex + pageSize
  );

  /* ================= LOAD ================= */
  async function loadCompanies() {
    const res = await API.get("/companies");
    setCompanies(res.data);
  }

  function normalizeWebsite(url) {
    if (!url) return "";

    url = url.trim();

    // If already has protocol, keep it
    if (/^https?:\/\//i.test(url)) {
      return url;
    }

    // If starts with www or domain, add https
    return "https://" + url;
  }


  /* ================= ADD ================= */
  async function addCompany(e) {
    e.preventDefault();

    await API.post("/companies", {
      ...form,
      website: normalizeWebsite(form.website),
      maxStudents: Number(form.maxStudents),
    });

    setForm({});
    setShowAddForm(false);
    loadCompanies();
  }


  /* ================= TOGGLE ACTIVE ================= */
  async function toggleCompany(id) {
    await API.patch(`/companies/${id}/toggle`);
    loadCompanies();
  }

  return (
    <div className="space-y-8">

      {/* ================= ADD BUTTON ================= */}
      {!showAddForm && (
        <div className="flex justify-end">
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-cyan-600 px-5 py-2 rounded-xl font-semibold hover:bg-cyan-500"
          >
            + Add Company
          </button>
        </div>
      )}

      {/* ================= ADD COMPANY FORM ================= */}
      {showAddForm && (
        <form
          onSubmit={addCompany}
          className="p-6 bg-slate-800 rounded-xl space-y-4 border border-slate-700"
        >
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-cyan-300">
              Add Company
            </h2>

            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-sm text-slate-300 hover:text-white"
            >
              ← Back
            </button>
          </div>

          <input
            className="w-full p-2 rounded bg-slate-700"
            placeholder="Company Name"
            value={form.name || ""}
            onChange={e => setForm({ ...form, name: e.target.value })}
            required
          />

          <input
            className="w-full p-2 rounded bg-slate-700"
            placeholder="Website"
            value={form.website || ""}
            onChange={e => setForm({ ...form, website: e.target.value })}
          />

          <input
            className="w-full p-2 rounded bg-slate-700"
            placeholder="Location"
            value={form.location || ""}
            onChange={e => setForm({ ...form, location: e.target.value })}
          />

          <input
            className="w-full p-2 rounded bg-slate-700"
            placeholder="Established Year"
            type="number"
            value={form.estd || ""}
            onChange={e => setForm({ ...form, estd: e.target.value })}
          />

          <input
            className="w-full p-2 rounded bg-slate-700"
            placeholder="Max Students"
            type="number"
            value={form.maxStudents || ""}
            onChange={e => setForm({ ...form, maxStudents: e.target.value })}
            required
          />

          <div className="flex gap-3">
            <button className="bg-green-600 px-5 py-2 rounded font-semibold hover:bg-green-500">
              Save
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="bg-slate-600 px-5 py-2 rounded hover:bg-slate-500"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* ================= COMPANY LIST ================= */}
      {!showAddForm && (
        <div className="space-y-6">
          {/* SEARCH + COUNT */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <input
              type="text"
              placeholder="Search company..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="bg-slate-900 border border-slate-700 px-4 py-2 rounded-xl text-white w-full md:w-64"
            />

            <div className="text-sm text-slate-300">
              Total Companies:
              <span className="ml-2 text-cyan-400 font-bold">
                {filteredCompanies.length}
              </span>
            </div>
          </div>
          {visibleCompanies.map((c, idx) => (
            <div
              key={c._id}
              className={`p-5 rounded-xl flex justify-between items-start border ${c.isActive ? "bg-slate-700 border-slate-600" : "bg-slate-800 border-red-500/40"}`}
            >
              {/* INFO */}
              <div>
                {/* S.NO */}
                <div className="text-slate-400 text-sm mb-1">
                  #{startIndex + idx + 1}
                </div>

                <button
                  onClick={() => navigate(`/admin/companies/${c._id}`)}
                  className="text-lg font-bold text-cyan-300 hover:underline"
                >
                  {c.name}
                </button>

                <p className="text-sm text-slate-300">{c.location}</p>
                <a
                  href={c.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-cyan-400 hover:underline"
                >
                  {c.website}
                </a>
                <p className="text-xs text-slate-200 mt-1">
                  Selected: {c.selectedCount} / {c.maxStudents}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-800 rounded-lg px-3 py-2 border border-slate-600">
                    <p className="text-slate-400">Initial Approved</p>
                    <p className="text-cyan-300 font-bold text-lg">
                      {c.initialApprovedCount ?? 0}
                    </p>
                  </div>

                  <div className="bg-slate-800 rounded-lg px-3 py-2 border border-slate-600">
                    <p className="text-slate-400">Final Approved</p>
                    <p className="text-green-400 font-bold text-lg">
                      {c.finalApprovedCount ?? 0}
                    </p>
                  </div>
                </div>
                <p className={`text-xs mt-1 font-semibold
                  ${c.isActive ? "text-green-400" : "text-red-400"}
                `}>
                  Status: {c.isActive ? "Active" : "Disabled"}
                </p>
              </div>

              {/* ACTIONS */}
              <div className="flex gap-2">
                {/* VIEW DETAILS */}
                <button
                  onClick={() => setSelectedCompany(c)}
                  className="px-4 py-2 rounded text-sm font-semibold bg-cyan-600 hover:bg-cyan-500"
                >
                  View
                </button>

                {/* TOGGLE */}
                <button
                  onClick={() => toggleCompany(c._id)}
                  className={`px-4 py-2 rounded text-sm font-semibold
                    ${c.isActive
                      ? "bg-red-600 hover:bg-red-500"
                      : "bg-green-600 hover:bg-green-500"}
                    `}
                >
                  {c.isActive ? "Disable" : "Activate"}
                </button>
              </div>
            </div>
          ))}
          {companies.length === 0 && (
            <p className="text-center text-slate-400">
              No companies found
            </p>
          )}
        </div>
      )}

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 flex-wrap mt-4">
          <button
            onClick={() => page > 1 && setPage(page - 1)}
            className="px-4 py-2 bg-slate-800 rounded hover:bg-slate-700"
          >
            Prev
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-4 py-2 rounded ${page === i + 1
                  ? "bg-cyan-600 text-white"
                  : "bg-slate-800 text-slate-300"
                }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => page < totalPages && setPage(page + 1)}
            className="px-4 py-2 bg-slate-800 rounded hover:bg-slate-700"
          >
            Next
          </button>
        </div>
      )}

      {selectedCompany && (
        <CompanyDetails
          company={selectedCompany}
          onClose={() => setSelectedCompany(null)}
        />
      )}
    </div>
  );
}
