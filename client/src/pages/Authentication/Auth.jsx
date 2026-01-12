import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../services/api";
import { useTechnologies } from "../../../hooks/useTechnologies";


/* ---------------- FLOATING INPUT ---------------- */
function FloatingInput({
  id,
  label,
  type = "text",
  value,
  onChange,
  required = false,
  autoComplete = "off",
  showTogglePassword = false,
}) {
  const [showPassword, setShowPassword] = useState(false);

  const finalType =
    type === "password" ? (showPassword ? "text" : "password") : type;

  return (
    <div className="relative">
      <input
        id={id}
        name={id}
        type={finalType}
        value={value}
        onChange={onChange}
        required={required}
        autoComplete={autoComplete}
        placeholder={label}
        className="peer w-full rounded-xl bg-slate-700 px-4 pt-6 pb-2
                   text-white placeholder-transparent focus:outline-none
                   focus:ring-2 focus:ring-cyan-400 transition"
      />

      <label
        htmlFor={id}
        className="absolute left-4 top-3 text-slate-300 text-sm transition-all
                   peer-placeholder-shown:top-4 peer-placeholder-shown:text-base
                   peer-placeholder-shown:text-slate-400 peer-focus:top-2 
                   peer-focus:text-xs peer-focus:text-cyan-300"
      >
        {label}
      </label>

      {showTogglePassword && type === "password" && (
        <button
          type="button"
          onClick={() => setShowPassword((s) => !s)}
          className="absolute right-3 top-3 text-xs bg-slate-600/50 px-2 py-1
                     rounded text-slate-200 hover:bg-slate-600"
        >
          {showPassword ? "Hide" : "Show"}
        </button>
      )}
    </div>
  );
}

/* ---------------- MAIN AUTH ---------------- */
export default function Auth() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const technologies = useTechnologies();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    course: "",
    password: "",
  });

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const switchMode = (m) => {
    setError("");
    setMode(m);
  };

  const nameRegex = /^[A-Z][a-z]+(?: [A-Z][a-z]+)*$/;

  /* ---------------- VALIDATION ---------------- */
  const validateSignup = () => {
    if (!nameRegex.test(form.name)) {
      setError(
        "Full Name must contain only letters and each word must start with a capital letter (e.g. John Doe)"
      );
      return false;
    }
    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Phone must be 10 digits.");
      return false;
    }
    return true;
  };

  /* ---------------- SUBMIT ---------------- */
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      /* -------- LOGIN -------- */
      if (mode === "login") {
        const res = await API.post("/auth/login", {
          email: form.email,
          password: form.password,
        });

        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));

        /* ✅ FIX: FORCE FULL RELOAD */
        window.location.href =
          res.data.user.role === "admin"
            ? "/admin/students"
            : "/dashboard";
        return;
      }

      /* -------- SIGNUP -------- */
      if (mode === "signup") {
        const cleanName = form.name.trim().replace(/\s+/g, " ");

        if (!nameRegex.test(cleanName)) {
          setError(
            "Full Name must contain only letters and each word must start with a capital letter (e.g. John Doe)"
          );
          setLoading(false);
          return;
        }

        if (!/^[0-9]{10}$/.test(form.phone)) {
          setError("Phone must be 10 digits.");
          setLoading(false);
          return;
        }

        const res = await API.post("/auth/signup", {
          ...form,
          name: cleanName,
        });

        navigate(
          `/verify-otp?userId=${res.data.userId}&email=${encodeURIComponent(
            res.data.email
          )}`
        );
        return;
      }
      
      // This line should never be reached
      console.error("Invalid mode:", mode);
      setError("Invalid mode selected");
      
    } catch (err) {
      // Handle disabled/removed status errors from backend
      const errorMsg = err.response?.data?.msg || "Something went wrong";
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-start justify-center min-h-screen px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="bg-slate-900/60 rounded-2xl p-8 shadow-2xl border border-slate-700">

          {/* TOGGLE */}
          <div className="flex mb-6">
            <button
              onClick={() => switchMode("login")}
              className={`flex-1 py-2 text-lg font-bold rounded-l-xl ${mode === "login"
                ? "bg-cyan-600 text-white"
                : "bg-slate-700 text-slate-300"
                }`}
            >
              Login
            </button>

            <button
              onClick={() => switchMode("signup")}
              className={`flex-1 py-2 text-lg font-bold rounded-r-xl ${mode === "signup"
                ? "bg-cyan-600 text-white"
                : "bg-slate-700 text-slate-300"
                }`}
            >
              Signup
            </button>
          </div>

          <h2 className="text-3xl font-bold mb-6 text-cyan-400 text-center">
            {mode === "login" ? "Login" : "Create Account"}
          </h2>

          {error && (
            <div className="bg-red-600 text-white p-2 rounded mb-4 text-center">
              {error}
            </div>
          )}

          {/* FORM */}
          <form onSubmit={submit} className="space-y-5">
            {mode === "signup" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FloatingInput
                  id="name"
                  label="Full Name"
                  value={form.name}
                  onChange={(e) => {
                    let value = e.target.value;

                    // 1️⃣ Allow letters + space ONLY
                    value = value.replace(/[^A-Za-z ]/g, "");

                    // 2️⃣ Allow typing spaces naturally (DO NOT split/join here)
                    // 3️⃣ Capitalize words safely
                    value = value.replace(/\b\w/g, (char) => char.toUpperCase());

                    update("name", value);
                  }}
                  required
                />
                {form.name && !nameRegex.test(form.name) && (
                  <p className="text-xs text-red-400 mt-1">
                    Use capitalized words only (e.g. John Doe)
                  </p>
                )}
                <FloatingInput
                  id="phone"
                  label="Phone Number"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "");
                    if (v.length <= 10) update("phone", v);
                  }}
                  required
                />
                <select
                  value={form.course}
                  onChange={(e) => update("course", e.target.value)}
                  required
                  className="w-full rounded-xl bg-slate-700 px-4 py-3 text-white"
                >
                  <option value="">-- Select Course --</option>
                  {technologies.map(t => (
                    <option key={t._id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <FloatingInput
              id="email"
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              required
            />

            <FloatingInput
              id="password"
              label={mode === "login" ? "Password" : "Create Password"}
              type="password"
              value={form.password}
              onChange={(e) => update("password", e.target.value)}
              required
              showTogglePassword
            />

            {mode === "login" && (
              <p
                className="text-cyan-400 text-sm text-center cursor-pointer hover:underline"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot Password?
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold"
            >
              {loading
                ? mode === "login"
                  ? "Logging in..."
                  : "Verifying..."
                : mode === "login"
                  ? "Login"
                  : "Sign Up"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}