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
  const [editCompany, setEditCompany] = useState(null);
  const [error, setError] = useState("");
  const [showDisabled, setShowDisabled] = useState(false);
  const [companyTypeFilter, setCompanyTypeFilter] = useState("WITH_PF");
  const navigate = useNavigate();

  useEffect(() => {
    loadCompanies();
  }, []);

  // 🔍 SEARCH FILTER
  const filteredCompanies = companies.filter(c => {
    const matchesSearch = c.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus = showDisabled
      ? !c.isActive
      : c.isActive;

    const matchesType = c.companyType === companyTypeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });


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
  async function saveCompany(e) {
    e.preventDefault();
    setError("");

    const { name, website, location, estd, maxStudents } = form;

    // ❌ Validation
    if (!name || !website || !location || !estd || !maxStudents) {
      setError("All fields are required");
      return;
    }

    if (Number(estd) < 1800 || Number(estd) > new Date().getFullYear()) {
      setError("Established year is invalid");
      return;
    }

    if (Number(maxStudents) <= 0) {
      setError("Max students must be greater than 0");
      return;
    }

    const payload = {
      name: name.trim(),
      website: normalizeWebsite(website),
      location: location.trim(),
      estd: Number(estd),
      maxStudents: Number(maxStudents),
      companyType: form.companyType,
    };

    try {
      if (editCompany) {
        await API.put(`/companies/${editCompany._id}`, payload);
      } else {
        await API.post("/companies", payload);
      }

      setForm({});
      setEditCompany(null);
      setShowAddForm(false);
      loadCompanies();
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to save company");
    }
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
          onSubmit={saveCompany}
          className="p-6 bg-slate-800 rounded-xl space-y-4 border border-slate-700"
        >
          {error && (
            <div className="bg-red-600/20 border border-red-500 text-red-300 px-4 py-2 rounded">
              {error}
            </div>
          )}
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-cyan-300">
              {editCompany ? "Edit Company" : "Add Company"}
            </h2>

            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-sm text-slate-300 hover:text-white"
            >
              ← Back
            </button>
          </div>

          <select
            value={form.companyType || ""}
            onChange={e => setForm({ ...form, companyType: e.target.value })}
            className="w-full p-2 rounded bg-slate-700"
            required
          >
            <option value="">Select Company Type</option>
            <option value="WITH_PF">With-PF Company</option>
            <option value="WITHOUT_PF">Without-PF Company</option>
            <option value="INTERNSHIP">Internship Company</option>
          </select>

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
              onClick={() => {
                setShowAddForm(false);
                setEditCompany(null);
                setForm({});
              }}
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

          {/* SEARCH + TOGGLE */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* SEARCH */}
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

            <select
              value={companyTypeFilter}
              onChange={e => {
                setCompanyTypeFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-900 border border-slate-700 px-4 py-2 rounded-xl text-white"
            >
              <option value="WITH_PF">With-PF Companies</option>
              <option value="WITHOUT_PF">Without-PF Companies</option>
              <option value="INTERNSHIP">Internship Companies</option>
            </select>


            {/* RIGHT SIDE */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setShowDisabled(prev => !prev);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl font-semibold ${showDisabled
                  ? "bg-green-600 hover:bg-green-500"
                  : "bg-red-600 hover:bg-red-500"
                  }`}
              >
                {showDisabled ? "Show Active" : "Show Disabled"}
              </button>

              <div className="text-sm text-slate-300">
                Total:
                <span className="ml-2 text-cyan-400 font-bold">
                  {filteredCompanies.length}
                </span>
              </div>
            </div>
          </div>

          {/* COMPANY CARDS */}
          {visibleCompanies.map((c, idx) => (
            <div
              key={c._id}
              className={`p-5 rounded-xl flex justify-between items-start border ${c.isActive
                ? "bg-slate-700 border-slate-600"
                : "bg-slate-800 border-red-500/40"
                }`}
            >
              {/* INFO */}
              <div>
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

                <p
                  className={`text-xs mt-1 font-semibold ${c.isActive ? "text-green-400" : "text-red-400"
                    }`}
                >
                  Status: {c.isActive ? "Active" : "Disabled"}
                </p>
              </div>

              {/* ACTIONS */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedCompany(c)}
                  className="px-4 py-2 rounded text-sm font-semibold bg-cyan-600 hover:bg-cyan-500"
                >
                  View
                </button>

                {c.isActive && (
                  <button
                    onClick={() => {
                      setEditCompany(c);
                      setForm({
                        name: c.name,
                        website: c.website,
                        location: c.location,
                        estd: c.estd,
                        maxStudents: c.maxStudents,
                        companyType: c.companyType,
                      });
                      setShowAddForm(true);
                    }}
                    className="px-4 py-2 rounded text-sm font-semibold bg-yellow-600 hover:bg-yellow-500"
                  >
                    Edit
                  </button>
                )}

                <button
                  onClick={() => toggleCompany(c._id)}
                  className={`px-4 py-2 rounded text-sm font-semibold ${c.isActive
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-green-600 hover:bg-green-500"
                    }`}
                >
                  {c.isActive ? "Disable" : "Activate"}
                </button>
              </div>
            </div>
          ))}

          {filteredCompanies.length === 0 && (
            <p className="text-center text-slate-400">
              No companies found
            </p>
          )}
        </div>
      )}

      {/* PAGINATION */}
      {
        totalPages > 1 && (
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
        )
      }

      {
        selectedCompany && (
          <CompanyDetails
            company={selectedCompany}
            onClose={() => setSelectedCompany(null)}
          />
        )
      }
    </div >
  );
}
