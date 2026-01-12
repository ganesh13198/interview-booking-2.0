import { useState } from "react";
import { format } from "date-fns";

export default function MonthlyStudentBookings({
  student,
  bookings,
  onBack,
  month,
}) {
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const totalPages = Math.ceil(bookings.length / pageSize);
  const startIndex = (page - 1) * pageSize;
  const visibleBookings = bookings.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-6">

      {/* ================= HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-cyan-400">
            {student.name}
          </h2>
          <p className="text-sm text-slate-400">
            {student.employee_id} · {month}
          </p>
        </div>

        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 transition"
        >
          ← Back
        </button>
      </div>

      {/* ================= DESKTOP TABLE ================= */}
      <div className="hidden md:block bg-slate-900 rounded-2xl border border-slate-700 overflow-hidden">

        {/* Header */}
        <div className="grid grid-cols-[0.5fr_1.3fr_2fr_1fr_1fr_1fr_1fr_1.2fr]
                        bg-slate-800 text-cyan-300 text-sm font-semibold px-6 py-4">
          <div className="text-center">#</div>
          <div>Date</div>
          <div>Time</div>
          <div>Company</div>
          <div>Round</div>
          <div>Tech</div>
          <div>Desk</div>
          <div>Support</div>
        </div>

        {/* Rows */}
        <div className="divide-y divide-slate-700">
          {visibleBookings.map((b, idx) => {
            const s = new Date(b.slotStart);
            const e = new Date(b.slotEnd);
            if (isNaN(s) || isNaN(e)) return null;

            return (
              <div
                key={b._id}
                className="grid grid-cols-[0.5fr_1.3fr_2fr_1fr_1fr_1fr_1fr_1.2fr]
                           px-6 py-4 items-center hover:bg-slate-800 transition"
              >
                <div className="text-center text-slate-400">
                  {startIndex + idx + 1}
                </div>

                <div>{format(s, "dd MMM yyyy")}</div>
                <div className="text-slate-300">
                  {format(s, "hh:mm a")} – {format(e, "hh:mm a")}
                </div>
                <div>{b.company}</div>
                <div>{b.round}</div>
                <div>{b.technology}</div>
                <div className="font-mono">{b.desk || "-"}</div>
                <div>{b.supportBy || "-"}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= MOBILE CARDS ================= */}
      <div className="md:hidden space-y-4">
        {visibleBookings.map((b, idx) => {
          const s = new Date(b.slotStart);
          const e = new Date(b.slotEnd);
          if (isNaN(s) || isNaN(e)) return null;

          return (
            <div
              key={b._id}
              className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-2"
            >
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">
                  #{startIndex + idx + 1}
                </span>
                <span className="text-cyan-400 font-semibold">
                  {format(s, "dd MMM yyyy")}
                </span>
              </div>

              <div className="text-white font-semibold">
                {format(s, "hh:mm a")} – {format(e, "hh:mm a")}
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm text-slate-300">
                <div><b>Company:</b> {b.company}</div>
                <div><b>Round:</b> {b.round}</div>
                <div><b>Tech:</b> {b.technology}</div>
                <div><b>Desk:</b> {b.desk || "-"}</div>
                <div className="col-span-2">
                  <b>Support:</b> {b.supportBy || "-"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= PAGINATION ================= */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 flex-wrap">
          <button
            onClick={() => page > 1 && setPage(page - 1)}
            className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700"
          >
            Prev
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-4 py-2 rounded ${
                page === i + 1
                  ? "bg-cyan-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            onClick={() => page < totalPages && setPage(page + 1)}
            className="px-4 py-2 rounded bg-slate-800 hover:bg-slate-700"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
