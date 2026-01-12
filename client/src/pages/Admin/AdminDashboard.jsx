// client/src/pages/Admin/AdminDashboard.jsx
import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { getSocket } from "../../socket";
import { useDocuments } from "../../context/DocumentContext";
import { useNavigate } from "react-router-dom";

function ActionModal({
  show,
  title,
  message,
  onAction,
  confirmText = "Confirm",
  cancelText = "Cancel"
}) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50">
      <div className="bg-slate-900 border border-cyan-400/40 rounded-2xl p-6 w-96 text-center shadow-lg">
        <div className="text-cyan-300 text-xl font-bold mb-4">{title}</div>
        <p className="text-slate-200 mb-6">{message}</p>
        <div className="flex justify-center gap-3">
          <button
            onClick={() => onAction(true)}
            className="px-5 py-2 bg-green-600 text-white rounded-xl hover:bg-green-500"
          >
            {confirmText}
          </button>
          <button
            onClick={() => onAction(false)}
            className="px-5 py-2 bg-red-600 text-white rounded-xl hover:bg-red-500"
          >
            {cancelText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [students, setStudents] = useState([]);
  const { adminDocs, loadAdminDocs } = useDocuments();
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // 🔔 STUDENT PENDING APPROVALS
  const pendingApprovals = students.filter(
    s => s.status === "pending"
  );

  // 📄 DOCUMENT REQUESTS (ADMIN)
  const initialDocPending = adminDocs.filter(
    d => d.initialAppliedAt && !d.initialApproved
  );

  const finalDocPending = adminDocs.filter(
    d => Object.keys(d.finalFormData || {}).length > 0 && !d.finalApproved
  );

  const resetRequests = adminDocs.filter(
    d => d.status === "RESET_REQUESTED"
  );

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    disabled: 0
  });

  const [modal, setModal] = useState({
    show: false,
    type: null, // "approve", "disable", "remove", "enable"
    studentId: null,
    studentName: null,
    studentStatus: null,
  });

  // Calculate statistics from students
  const calculateStats = (studentsList) => {
    return {
      total: studentsList.length,
      pending: studentsList.filter(s => s.status === "pending").length,
      approved: studentsList.filter(s => s.status === "approved").length,
      disabled: studentsList.filter(s => s.status === "disabled").length
    };
  };

  async function loadStudents() {
    try {
      setLoading(true);
      const res = await API.get("/admin/students");
      setStudents(res.data);
      setFiltered(res.data);
      setStats(calculateStats(res.data));
    } catch (err) {
      console.error("Error loading students:", err);
      setStudents([]);
      setFiltered([]);
      setStats({ total: 0, pending: 0, approved: 0, disabled: 0 });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    loadAdminDocs();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const handler = () => {
      loadStudents();
    };

    socket.on("student-verified", handler);
    socket.on("student-updated", handler);
    socket.on("document-reset-requested", handler);
    socket.on("document-reset-approved", handler);

    return () => {
      socket.off("student-verified", handler);
      socket.off("student-updated", handler);
      socket.off("document-reset-requested", handler);
      socket.off("document-reset-approved", handler);
    };
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();

    let result = students.filter(st =>
      st.name.toLowerCase().includes(q) ||
      st.employee_id?.toLowerCase().includes(q) ||
      st.course?.toLowerCase().includes(q) ||
      st.phone?.toLowerCase().includes(q)
    );

    if (statusFilter === "pending") {
      result = result.filter(st => st.status === "pending");
    } else if (statusFilter === "disabled") {
      result = result.filter(st => st.status === "disabled");
    } else if (statusFilter === "approved") {
      result = result.filter(st => st.status === "approved");
    }

    setFiltered(result);
    setPage(1);
  }, [search, students, statusFilter]);

  const pageCount = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleModalAction(yes) {
    if (!yes) {
      setModal({ show: false, type: null, studentId: null, studentName: null, studentStatus: null });
      return;
    }

    try {
      switch (modal.type) {
        case "approve":
          await API.put(`/admin/students/${modal.studentId}/approve`);
          break;
        case "disable":
          await API.put(`/admin/students/${modal.studentId}/disable`, {
            reason: "Admin disabled account"
          });
          break;
        case "enable":
          await API.put(`/admin/students/${modal.studentId}/enable`);
          break;
        case "remove":
          await API.delete(`/admin/students/${modal.studentId}`);
          break;
        default:
          console.error("Unknown modal type:", modal.type);
      }

      loadStudents();

    } catch (err) {
      console.error(`Error ${modal.type} student:`, err.response?.data || err);
      alert(`Failed to ${modal.type} student: ${err.response?.data?.msg || err.message}`);
    }

    setModal({ show: false, type: null, studentId: null, studentName: null, studentStatus: null });
  }

  const getModalConfig = (type, studentName, studentStatus) => {
    const configs = {
      approve: {
        title: "Approve Student",
        message: `Approve ${studentName}? This will allow them to access the student portal.`,
        confirmText: "Approve"
      },
      disable: {
        title: "Disable Student",
        message: `Disable ${studentName}? They won't be able to login but all their data will be preserved.`,
        confirmText: "Disable"
      },
      enable: {
        title: "Enable Student",
        message: `Enable ${studentName}? They will regain access to their account with all data intact.`,
        confirmText: "Enable"
      },
      remove: {
        title: "Remove Student",
        message: studentStatus === "pending"
          ? `Remove ${studentName}? This will permanently delete their pending account. They can sign up again with the same email.`
          : `Remove ${studentName}? This will permanently delete all their data including bookings and documents.`,
        confirmText: "Remove"
      }
    };
    return configs[type] || { title: "Confirm Action", message: "Are you sure?" };
  };

  const handleResetSearch = () => {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  };

  return (
    <>
      <ActionModal
        show={modal.show}
        title={getModalConfig(modal.type, modal.studentName, modal.studentStatus).title}
        message={getModalConfig(modal.type, modal.studentName, modal.studentStatus).message}
        confirmText={getModalConfig(modal.type, modal.studentName, modal.studentStatus).confirmText}
        onAction={handleModalAction}
      />

      <div className="p-6">
        <h2 className="text-3xl mb-6 text-cyan-400 font-bold">
          Student Management Dashboard
        </h2>

        {/* 🚨 ACTION REQUIRED – REQUEST OVERVIEW */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">

          {pendingApprovals.length > 0 && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <p className="text-sm text-yellow-300 font-semibold">
                Student Approvals
              </p>
              <p className="text-2xl font-bold text-yellow-400">
                {pendingApprovals.length}
              </p>
              <button
                onClick={() => setStatusFilter("pending")}
                className="mt-3 px-3 py-1 bg-yellow-600 text-black rounded text-sm"
              >
                View
              </button>
            </div>
          )}

          {initialDocPending.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <p className="text-sm text-blue-300 font-semibold">
                Initial Docs Pending
              </p>
              <p className="text-2xl font-bold text-blue-400">
                {initialDocPending.length}
              </p>
              <button
                onClick={() =>
                  navigate("/admin/documents", {
                    state: {
                      focus: "initial",
                    },
                  })
                }
                className="mt-3 px-3 py-1 bg-blue-600 rounded text-sm"
              >
                View
              </button>
            </div>
          )}

          {finalDocPending.length > 0 && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
              <p className="text-sm text-purple-300 font-semibold">
                Final Docs Pending
              </p>
              <p className="text-2xl font-bold text-purple-400">
                {finalDocPending.length}
              </p>
              <button
                onClick={() =>
                  navigate("/admin/documents", {
                    state: {
                      focus: "final",
                    },
                  })
                }
                className="mt-3 px-3 py-1 bg-purple-600 rounded text-sm"
              >
                View
              </button>
            </div>
          )}

          {resetRequests.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
              <p className="text-sm text-red-300 font-semibold">
                Reset Requests
              </p>
              <p className="text-2xl font-bold text-red-400">
                {resetRequests.length}
              </p>

              <button
                onClick={() =>
                  navigate("/admin/documents", {
                    state: { focus: "reset" }
                  })
                }
                className="mt-3 px-3 py-1 bg-red-600 rounded text-sm"
              >
                View
              </button>
            </div>
          )}
        </div>

        {/* Search and Controls */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by name, employee ID, course or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full p-3 bg-slate-800 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleResetSearch}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-4 py-2 rounded-lg ${statusFilter === "all" ? "bg-cyan-600" : "bg-slate-700 hover:bg-slate-600"}`}
          >
            All Students
          </button>
          <button
            onClick={() => setStatusFilter("pending")}
            className={`px-4 py-2 rounded-lg ${statusFilter === "pending" ? "bg-yellow-600" : "bg-slate-700 hover:bg-slate-600"}`}
          >
            Pending ({stats.pending})
          </button>
          <button
            onClick={() => setStatusFilter("approved")}
            className={`px-4 py-2 rounded-lg ${statusFilter === "approved" ? "bg-green-600" : "bg-slate-700 hover:bg-slate-600"}`}
          >
            Approved ({stats.approved})
          </button>
          <button
            onClick={() => setStatusFilter("disabled")}
            className={`px-4 py-2 rounded-lg ${statusFilter === "disabled" ? "bg-orange-600" : "bg-slate-700 hover:bg-slate-600"}`}
          >
            Disabled ({stats.disabled})
          </button>
        </div>

        {/* Student Count and Pagination Info */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-4">
          <div className="text-sm text-slate-400 mb-2 md:mb-0">
            Showing <span className="text-cyan-300 font-bold">{(page - 1) * pageSize + 1}</span> -{" "}
            <span className="text-cyan-300 font-bold">{Math.min(page * pageSize, filtered.length)}</span> of{" "}
            <span className="text-cyan-300 font-bold">{filtered.length}</span> students
            {statusFilter !== "all" && ` (filtered from ${students.length} total)`}
          </div>

          {pageCount > 1 && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className={`px-3 py-1 rounded ${page === 1 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                Previous
              </button>
              <span className="text-slate-300">
                Page <span className="font-bold">{page}</span> of {pageCount}
              </span>
              <button
                onClick={() => setPage(p => Math.min(pageCount, p + 1))}
                disabled={page === pageCount}
                className={`px-3 py-1 rounded ${page === pageCount ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto bg-slate-800 rounded-xl border border-slate-700">
          <table className="w-full">
            <thead className="bg-slate-700">
              <tr>
                <th className="p-4 text-left font-semibold text-slate-300">S.No</th>
                <th className="p-4 text-left font-semibold text-slate-300">Student</th>
                <th className="p-4 text-left font-semibold text-slate-300">Employee ID</th>
                <th className="p-4 text-left font-semibold text-slate-300">Course</th>
                <th className="p-4 text-left font-semibold text-slate-300">Phone</th>
                <th className="p-4 text-left font-semibold text-slate-300">Status</th>
                <th className="p-4 text-left font-semibold text-slate-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
                    </div>
                    <p className="mt-2 text-slate-400">Loading students...</p>
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    No students found matching your criteria
                  </td>
                </tr>
              ) : (
                paginated.map((s, i) => (
                  <tr
                    key={s._id}
                    className={`border-b transition-all duration-300
                      ${s.status === "pending"
                        ? "bg-yellow-500/10 ring-2 ring-yellow-500 animate-[pulse_2s_ease-in-out_infinite]"
                        : s.status === "disabled"
                          ? "bg-orange-500/10 ring-1 ring-orange-500"
                          : "border-slate-700 hover:bg-slate-750"
                      }
                    `}
                  >
                    <td className="p-4 text-center text-slate-300">
                      {(page - 1) * pageSize + i + 1}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-white">{s.name}</div>
                      <div className="text-sm text-slate-400">{s.email}</div>
                    </td>
                    <td className="p-4 font-mono text-cyan-300">
                      {s.employee_id || "-"}
                    </td>
                    <td className="p-4 text-slate-300">{s.course || "-"}</td>
                    <td className="p-4 text-slate-300">{s.phone || "-"}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${s.status === "approved"
                        ? "bg-green-600/20 text-green-400 border border-green-500/30"
                        : s.status === "disabled"
                          ? "bg-orange-600/20 text-orange-400 border border-orange-500/30"
                          : "bg-yellow-600/20 text-yellow-300 border border-yellow-500/30"
                        }`}>
                        {s.status === "pending" ? "Pending Approval" :
                          s.status === "disabled" ? "Disabled" : "Approved"}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">
                        {s.status === "pending" && (
                          <>
                            <button
                              onClick={() => setModal({
                                show: true,
                                type: "approve",
                                studentId: s._id,
                                studentName: s.name,
                                studentStatus: s.status
                              })}
                              className="px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setModal({
                                show: true,
                                type: "remove",
                                studentId: s._id,
                                studentName: s.name,
                                studentStatus: s.status
                              })}
                              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition-colors"
                            >
                              Remove
                            </button>
                          </>
                        )}

                        {s.status === "approved" && (
                          <button
                            onClick={() => setModal({
                              show: true,
                              type: "disable",
                              studentId: s._id,
                              studentName: s.name,
                              studentStatus: s.status
                            })}
                            className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 rounded-lg text-sm font-medium transition-colors"
                          >
                            Disable
                          </button>
                        )}

                        {s.status === "disabled" && (
                          <button
                            onClick={() => setModal({
                              show: true,
                              type: "enable",
                              studentId: s._id,
                              studentName: s.name,
                              studentStatus: s.status
                            })}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium transition-colors"
                          >
                            Enable
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination */}
        {pageCount > 1 && (
          <div className="flex flex-col md:flex-row justify-between items-center mt-6">
            <div className="text-sm text-slate-400 mb-4 md:mb-0">
              Showing {Math.min(filtered.length, pageSize)} of {filtered.length} results
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className={`px-3 py-1.5 rounded ${page === 1 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                First
              </button>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className={`px-3 py-1.5 rounded ${page === 1 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                Previous
              </button>

              {[...Array(Math.min(5, pageCount))].map((_, i) => {
                let pageNum;
                if (pageCount <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= pageCount - 2) {
                  pageNum = pageCount - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`px-3 py-1.5 rounded ${page === pageNum ? 'bg-cyan-600' : 'bg-slate-600 hover:bg-slate-500'}`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                onClick={() => setPage(p => Math.min(pageCount, p + 1))}
                disabled={page === pageCount}
                className={`px-3 py-1.5 rounded ${page === pageCount ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                Next
              </button>
              <button
                onClick={() => setPage(pageCount)}
                disabled={page === pageCount}
                className={`px-3 py-1.5 rounded ${page === pageCount ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-slate-600 hover:bg-slate-500'}`}
              >
                Last
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
