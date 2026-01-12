// client/src/context/AuthContext.jsx
import { createContext, useContext, useEffect, useState } from "react"; 
import API from "../services/api";
import { getSocket } from "../socket";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const u = localStorage.getItem("user");
    return u ? JSON.parse(u) : null;
  });
  const [loading, setLoading] = useState(true);

  async function loadUser() {
    try {
      const res = await API.get("/auth/me");
      
      // Check if user is disabled (only for students)
      if (res.data.role === "student" && res.data.status === "disabled") {
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/disabled";
        return;
      }
      
      // Check if user is removed (only for students)
      if (res.data.role === "student" && res.data.status === "removed") {
        setUser(null);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/auth";
        return;
      }
      
      setUser(res.data);
      localStorage.setItem("user", JSON.stringify(res.data));
    } catch {
      logout(true);
    } finally {
      setLoading(false);
    }
  }

  function logout(redirect = true) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    if (redirect) window.location.href = "/auth";
  }

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) loadUser();
    else setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;

    const socket = getSocket();
    
    // Join user-specific room
    socket.emit("join-user-room", user._id);
    
    const reloadUser = () => {
      loadUser();
    };

    // Listen for user-specific events
    socket.on("student-approved", (data) => {
      // Only react if this event is for the current user
      if (data.studentId === user._id) {
        reloadUser();
      }
    });
    
    socket.on("student-disabled", (data) => {
      // Only react if this event is for the current user AND user is a student
      if (data.studentId === user._id && user.role === "student") {
        logout(true);
      }
    });
    
    socket.on("student-enabled", (data) => {
      if (data.studentId === user._id) {
        reloadUser();
      }
    });
    
    socket.on("student-removed", (data) => {
      if (data.studentId === user._id && user.role === "student") {
        logout(true);
      }
    });
    
    return () => {
      socket.off("student-approved");
      socket.off("student-disabled");
      socket.off("student-enabled");
      socket.off("student-removed");
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);