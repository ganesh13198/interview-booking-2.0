import { useState } from "react";
import MonthlyBookings from "./MonthlyBookings";
import TodayBookings from "../Student/TodayBookings";


export default function AdminBookings() {
  const [view, setView] = useState("today"); // default

  return (
    <div className="p-6">
      {/* TOGGLE BUTTONS */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => setView("today")}
          className={`px-4 py-2 rounded-xl font-semibold ${
            view === "today"
              ? "bg-cyan-600 text-white"
              : "bg-slate-700 text-slate-300"
          }`}
        >
          Today Student Bookings
        </button>

        <button
          onClick={() => setView("monthly")}
          className={`px-4 py-2 rounded-xl font-semibold ${
            view === "monthly"
              ? "bg-cyan-600 text-white"
              : "bg-slate-700 text-slate-300"
          }`}
        >
          Monthly Booking History
        </button>
      </div>

      {/* CONTENT */}
      {view === "today" && <TodayBookings />}
      {view === "monthly" && <MonthlyBookings />}
    </div>
  );
}
