import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { getSocket } from "../../socket";

export default function Dashboard() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user"))
  );
  const [todayBookings, setTodayBookings] = useState(0);
  const [loading, setLoading] = useState(true);

  /* 🔥 SOCKET */
  useEffect(() => {
    if (!user) return;

    const socket = getSocket();

    const handler = async (data) => {
      if (data?.studentId === user._id) {
        const res = await API.get("/auth/me");
        localStorage.setItem("user", JSON.stringify(res.data));
        setUser(res.data);
      }
    };

    socket.on("student-approved", handler);
    return () => socket.off("student-approved", handler);
  }, [user]);

  /* LOAD BOOKINGS */
  useEffect(() => {
    loadTodayBookings();
  }, []);

  async function loadTodayBookings() {
    try {
      setLoading(true);
      const res = await API.get("/bookings/me");

      const today = new Date().toISOString().slice(0, 10);
      const todays = res.data.filter(b =>
        b.slotStart.startsWith(today)
      );

      setTodayBookings(todays.length);
    } catch {
      setTodayBookings(0);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-3xl mb-2 text-cyan-400">
        Welcome, {user?.name}
        <p>Employee_id - {user?.employee_id}</p>
        <p>{user?.course} - Student</p>
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="p-4 bg-slate-800 rounded-xl">
          <div className="text-sm text-slate-400">Today's Bookings</div>
          <div className="text-3xl font-bold text-cyan-400">
            {loading ? "..." : `${todayBookings} / 5`}
          </div>
        </div>

        <div className="p-4 bg-slate-800 rounded-xl">
          <div className="text-sm text-slate-400">Status</div>
          <div className={`text-xl font-semibold ${
            user?.status === "approved"
              ? "text-green-400"
              : "text-yellow-400"
          }`}>
            {user?.status === "approved"
              ? "Approved"
              : "Waiting for Admin Approval"}
          </div>
        </div>

        <a
          href="/book"
          className="p-4 bg-cyan-600 rounded-xl text-center font-semibold"
        >
          + Book Interview
        </a>
      </div>
    </div>
  );
}
