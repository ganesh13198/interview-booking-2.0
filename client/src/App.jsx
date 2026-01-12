// client/src/App.jsx
import { Routes, Route, Navigate } from "react-router-dom";

/* ================= AUTH ================= */
import Auth from "./pages/Authentication/Auth";
import VerifyOTP from "./pages/Authentication/VerifyOTP";
import ForgotPassword from "./pages/Authentication/ForgotPassword";
import ResetPassword from "./pages/Authentication/ResetPassword";
import NotFound from "./pages/Authentication/NotFound";
import DisabledPage from "./pages/Student/DisabledPage";

/* ================= STUDENT ================= */
import Dashboard from "./pages/Student/StudentDashboard";
import MyBookings from "./pages/Student/MyBookings";
import EditBooking from "./pages/Student/EditBooking";
import BookInterview from "./pages/Student/BookingInterviewSlot";
import CompanyDocs from "./pages/Student/CompanyDocs";
import FullDayView from "./pages/Student/FullDayView";
import TodayBookings from "./pages/Student/TodayBookings";


/* ================= ADMIN ================= */
import AdminStudents from "./pages/Admin/AdminDashboard";
import AdminDocuments from "./pages/Admin/AdminDocuments";
import AdminStudentDocuments from "./pages/Admin/AdminStudentDocuments";
import AdminCompanies from "./pages/Admin/AdminCompanies";
import StudentCompanyDetails from "./pages/Admin/StudentCompanyDetails";
import AdminStudentDetails from "./pages/Admin/AdminStudentDetails";
import AdminDesks from "./pages/Admin/AdminDesks";
import AdminSupportStaff from "./pages/Admin/AdminSupportStaff";
import AdminBookings from "./pages/Admin/AdminBookings";

/* ================= CORE ================= */
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";



export default function App() {
  const { user } = useAuth();

  return (
    <div
      className="
        min-h-screen pt-24 px-6
        bg-linear-to-br from-slate-900/80 via-slate-800/80 to-slate-900/80
        text-white bg-cover bg-center
      "
      style={{
        backgroundImage: "url('https://i.postimg.cc/vmXGMpr3/Aikya-AI.png')",
        backgroundBlendMode: "overlay",
      }}
    >
      <Navbar />

      <div className="max-w-6xl mx-auto">
        <Routes>
          {/* ================= AUTH ================= */}
          <Route
            path="/auth"
            element={
              user ? (
                user.role === "admin" ? (
                  <Navigate to="/admin/students" replace />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Auth />
              )
            }
          />

          <Route path="/" element={<Navigate to="/auth" replace />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route path="/disabled" element={<DisabledPage />} />

          {/* ================= STUDENT ================= */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute role="student">
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/book"
            element={
              <ProtectedRoute role="student">
                <BookInterview />
              </ProtectedRoute>
            }
          />

          <Route
            path="/edit-booking/:id"
            element={
              <ProtectedRoute role="student">
                <EditBooking />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mybookings"
            element={
              <ProtectedRoute role="student">
                <MyBookings />
              </ProtectedRoute>
            }
          />

          {/* ⭐ SINGLE ENTRY POINT FOR ALL STUDENT DOCUMENT FLOW */}
          <Route
            path="/company-docs"
            element={
              <ProtectedRoute role="student">
                <CompanyDocs />
              </ProtectedRoute>
            }
          />


          {/* ================= ADMIN ================= */}
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute role="admin">
                <AdminStudents />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/documents"
            element={
              <ProtectedRoute role="admin">
                <AdminDocuments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/documents/:id"
            element={
              <ProtectedRoute role="admin">
                <AdminStudentDocuments />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/companies"
            element={
              <ProtectedRoute role="admin">
                <AdminCompanies />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/companies/:id"
            element={
              <ProtectedRoute role="admin">
                <StudentCompanyDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/students/:id"
            element={
              <ProtectedRoute role="admin">
                <AdminStudentDetails />
              </ProtectedRoute>
            }
          />

          <Route
  path="/admin/bookings"
  element={
    <ProtectedRoute role="admin">
      <AdminBookings />
    </ProtectedRoute>
  }
/>


          <Route
            path="/admin/desks"
            element={
              <ProtectedRoute role="admin">
                <AdminDesks />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/support-staff"
            element={
              <ProtectedRoute role="admin">
                <AdminSupportStaff />
              </ProtectedRoute>
            }
          />

          {/* ================= SHARED ================= */}
          <Route
            path="/fullday"
            element={
              <ProtectedRoute>
                <FullDayView />
              </ProtectedRoute>
            }
          />

          <Route
            path="/today-bookings"
            element={
              <ProtectedRoute>
                <TodayBookings />
              </ProtectedRoute>
            }
          />

          {/* ================= NOT FOUND ================= */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </div>
  );
}
