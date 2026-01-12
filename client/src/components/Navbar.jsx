import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  LayoutDashboard,
  Calendar,
  BookOpen,
  Users,
  FileText,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-slate-900/90 backdrop-blur-xl border-b border-slate-700/60">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-20 flex items-center justify-between gap-4">

        {/* ================= LOGO ================= */}
        <Link
          to={user.role === "admin" ? "/admin/students" : "/dashboard"}
          className="flex items-center gap-3 shrink-0"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden ring-2 ring-cyan-400/50">
            <img
              src="https://i.postimg.cc/vmXGMpr3/Aikya-AI.png"
              alt="logo"
              className="w-full h-full object-cover"
            />
          </div>

          {/* ✅ NOW VISIBLE ON MOBILE */}
          <div className="flex flex-col leading-tight">
            <span className="text-sm sm:text-base font-extrabold text-cyan-300">
              AIKYA-AI INFOTECH
            </span>
            <span className="text-[10px] sm:text-xs text-slate-400">
              Smart Booking System
            </span>
          </div>
        </Link>
        {/* ================= DESKTOP NAV ================= */}
        <nav className="hidden md:flex flex-1 justify-center gap-2 overflow-x-auto hide-scrollbar">
          {user.role === "student" && (
            <>
              <NavItem to="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" active={isActive("/dashboard")} />
              <NavItem to="/book" icon={<BookOpen size={16} />} label="Book Slot" active={isActive("/book")} />
              <NavItem to="/mybookings" icon={<Calendar size={16} />} label="My Bookings" active={isActive("/mybookings")} />
              <NavItem to="/today-bookings" icon={<Calendar size={16} />} label="Today View" active={isActive("/today-bookings")} />
              <NavItem to="/company-docs" icon={<FileText size={16} />} label="Company Docs" active={isActive("/company-docs")} />
              <NavItem to="/fullday" icon={<Calendar size={16} />} label="Full Day" active={isActive("/fullday")} />
            </>
          )}

          {user.role === "admin" && (
            <>
              <NavItem to="/admin/students" icon={<Users size={16} />} label="Students" active={isActive("/admin/students")} />
              <NavItem to="/admin/documents" icon={<FileText size={16} />} label="Documents" active={isActive("/admin/documents")} />
              <NavItem to="/admin/companies" icon={<Users size={16} />} label="Companies" active={isActive("/admin/companies")} />
              <NavItem to="/admin/bookings" icon={<Calendar size={16} />} label="Bookings" active={isActive("/admin/bookings")} />
              <NavItem to="/admin/desks" icon={<LayoutDashboard size={16} />} label="Systems" active={isActive("/admin/desks")} />
              <NavItem to="/admin/support-staff" icon={<Users size={16} />} label="Support Staff" active={isActive("/admin/support-staff")} />
            </>
          )}
        </nav>

        {/* ================= RIGHT ================= */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <span className="text-sm text-slate-300 truncate max-w-[140px]">
            {user.name}
          </span>
          <button
            onClick={logout}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded-xl text-sm font-semibold"
          >
            Logout
          </button>
        </div>

        {/* ================= MOBILE TOGGLE ================= */}
        <button
          className="md:hidden text-slate-200"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
      {/* ================= MOBILE MENU ================= */}
      {menuOpen && (
        <div className="md:hidden bg-slate-800 px-6 py-5 space-y-3 border-t border-slate-700">
          {user.role === "student" && (
            <>
              <MobileItem to="/dashboard" label="Dashboard" close={setMenuOpen} />
              <MobileItem to="/book" label="Book Slot" close={setMenuOpen} />
              <MobileItem to="/mybookings" label="My Bookings" close={setMenuOpen} />
              <MobileItem to="/today-bookings" label="Today View" close={setMenuOpen} />
              <MobileItem to="/company-docs" label="Company Docs" close={setMenuOpen} />
              <MobileItem to="/fullday" label="Full Day View" close={setMenuOpen} />
            </>
          )}

          {user.role === "admin" && (
            <>
              <MobileItem to="/admin/students" label="Students" close={setMenuOpen} />
              <MobileItem to="/admin/documents" label="Documents" close={setMenuOpen} />
              <MobileItem to="/admin/companies" label="Companies" close={setMenuOpen} />
              <MobileItem to="/admin/bookings" label="Bookings" close={setMenuOpen} />
              <MobileItem to="/admin/desks" label="Systems" close={setMenuOpen} />
              <MobileItem to="/admin/support-staff" label="Support Staff" close={setMenuOpen} />
            </>
          )}

          <button
            onClick={() => {
              setMenuOpen(false);
              logout();
            }}
            className="w-full py-3 bg-red-600 rounded-xl font-semibold"
          >
            Logout
          </button>
        </div>
      )}
    </header>
  );
}

/* ================= HELPERS ================= */

function NavItem({ to, icon, label, active }) {
  return (
    <Link
      to={to}
      className={`
        flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium
        transition
        ${active
          ? "bg-cyan-500/20 text-cyan-300"
          : "text-slate-300 hover:bg-slate-800"}
      `}
    >
      {icon}
      <span className="hidden lg:inline">{label}</span>
    </Link>
  );
}

function MobileItem({ to, label, close }) {
  return (
    <Link
      to={to}
      onClick={() => close(false)}
      className="block py-2 text-slate-200 hover:text-white"
    >
      {label}
    </Link>
  );
}
