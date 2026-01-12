import { useEffect, useState } from "react";
import API from "../../services/api";
import MonthlyStudentBookings from "./MonthlyStudentBookings";


export default function MonthlyBookings() {
  const [month, setMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [data, setData] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const pageSize = 8;


  async function loadMonth() {
    setLoading(true);
    const res = await API.get(`/bookings/by-month?month=${month}`);
    setData(res.data);
    setLoading(false);
  }

  useEffect(() => {
    loadMonth();
  }, [month]);

  // 🔍 SEARCH FILTER
  const filteredStudents = data?.students?.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.employee_id?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  // 📄 PAGINATION
  const totalPages = Math.ceil(filteredStudents.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const visibleStudents = filteredStudents.slice(
    startIndex,
    startIndex + pageSize
  );


  // 👉 STUDENT DETAILS PAGE
  if (selectedStudent) {
    return (
      <MonthlyStudentBookings
        student={selectedStudent}
        bookings={data.bookings.filter(
          b => b.student?.employee_id === selectedStudent.employee_id
        )}
        onBack={() => setSelectedStudent(null)}
        month={month}
      />
    );
  }

  return (
    <div className="space-y-6">

      {/* ================= HEADER ================= */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

        {/* Month Picker */}
        <div className="flex flex-col md:flex-row md:items-center gap-4 w-full">

          <input
            type="month"
            value={month}
            onChange={e => {
              setMonth(e.target.value);
              setPage(1);
            }}
            className="bg-slate-800 border border-slate-600 px-4 py-2 rounded-xl"
          />

          <input
            type="text"
            placeholder="Search student or ID..."
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className=" bg-slate-900 border border-slate-700 px-4 py-2 rounded-xl text-white w-full md:w-64"
          />

          {data && (
            <div className="text-slate-300 text-sm">
              Total Interviews:
              <span className="ml-2 text-cyan-400 font-bold">
                {data.totalBookings}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ================= CONTENT ================= */}
      {loading ? (
        <div className="bg-slate-800 p-8 rounded-xl text-center text-slate-300">
          Loading monthly bookings…
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden">

          {/* Table Header */}
          <div className="grid grid-cols-[0.6fr_2fr_1.5fr_1fr] bg-slate-800 text-cyan-300 text-sm font-semibold px-6 py-4">
            <div className="text-center text-md">S.No</div>
            <div>Student</div>
            <div className="text-center">Employee ID</div>
            <div className="text-center">Interview Count</div>
          </div>


          {/* Table Rows */}
          <div className="divide-y divide-slate-700">
            {visibleStudents.map((s, idx) => (
              <div
                key={s.employee_id}
                onClick={() =>
                  setSelectedStudent({
                    id: s.employee_id,
                    name: s.name,
                    employee_id: s.employee_id
                  })
                }
                className="grid grid-cols-[0.6fr_2fr_1.5fr_1fr] px-6 py-4 cursor-pointer hover:bg-slate-800 transition items-center"
              >
                {/* ✅ S.NO — THIS IS WHERE IT GOES */}
                <div className="text-slate-400 text-sm text-center">
                  {startIndex + idx + 1}
                </div>

                {/* Student Name */}
                <div className="font-medium text-white">
                  {s.name || "Unknown"}
                </div>

                {/* Employee ID */}
                <div className="text-center font-mono text-slate-300">
                  {s.employee_id || "-"}
                </div>

                {/* Interview Count */}
                <div className="text-center">
                  <span className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-400 font-bold text-sm">
                    {s.count}
                  </span>
                </div>
              </div>
            ))}
            {data?.students?.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                No bookings found for this month
              </div>
            )}
          </div>
          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6 flex-wrap">
              <button
                onClick={() => page > 1 && setPage(page - 1)}
                className="px-4 py-2 bg-slate-800 rounded"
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
                className="px-4 py-2 bg-slate-800 rounded"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
