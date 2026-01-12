// client/src/pages/Student/DisabledPage.jsx
export default function DisabledPage() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-900">
      <div className="bg-slate-800 p-8 rounded-2xl border border-red-500 max-w-md text-center">
        <h2 className="text-2xl font-bold text-red-400 mb-4">Account Disabled</h2>
        <p className="text-slate-300 mb-6">
          Your account has been disabled by the admin. Please contact the administrator for more information.
        </p>
        <button
          onClick={() => window.location.href = "/auth"}
          className="bg-cyan-600 px-6 py-2 rounded-lg hover:bg-cyan-500 transition"
        >
          Return to Login
        </button>
      </div>
    </div>
  );
}