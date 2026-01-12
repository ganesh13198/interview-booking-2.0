import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  /* ------------------ LOADING STATE ------------------ */
  if (loading) {
    return (
      <div className="p-6 text-center text-cyan-400 font-semibold">
        Validating session...
      </div>
    );
  }

  /* ------------------ NOT LOGGED IN ------------------ */
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  /* ------------------ ROLE PROTECTION ------------------ */
  if (role && user.role !== role) {
    return <Navigate to="/auth" replace />;
  }

  /* ------------------ STUDENT APPROVAL CHECK ------------------ */
  if (user.role === "student" && user.status !== "approved") {
    return (
      <div className="p-6 text-center text-yellow-400">
        <h2 className="text-2xl mb-3 font-bold">Account Pending Approval</h2>
        <p>
          Your account is waiting for admin approval.  
          Please check back later.
        </p>
      </div>
    );
  }

  /* ------------------ ACCESS GRANTED ------------------ */
  return children;
}
