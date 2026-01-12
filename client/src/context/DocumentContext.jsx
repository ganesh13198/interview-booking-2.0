import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";
import { getSocket } from "../socket";
import { useAuth } from "./AuthContext";


const DocumentContext = createContext();

export function DocumentProvider({ children }) {
  const { user } = useAuth();
  const [myDocument, setMyDocument] = useState(null);
  const [loadingMyDocument, setLoadingMyDocument] = useState(true);
  const [history, setHistory] = useState([]); // ✅ NEW
  const [adminDocs, setAdminDocs] = useState([]);

  /* ================= LOADERS ================= */

  const loadMyDocument = async () => {
  try {
    setLoadingMyDocument(true);
    const res = await API.get("/documents/me");
    setMyDocument(res.data); // null OR document
  } finally {
    setLoadingMyDocument(false);
  }
};


  // ✅ LOAD HISTORY (RESET / COMPLETED)
  const loadHistory = async () => {
    const res = await API.get("/documents/history");
    setHistory(res.data || []);
  };

  const loadAdminDocs = async () => {
    const res = await API.get("/documents/admin");
    setAdminDocs(res.data);
  };

  /* ================= STUDENT ACTIONS ================= */

  const submitDocument = async (data) => {
    await API.post("/documents", data);
    await loadMyDocument();
    await loadHistory();
  };

  const submitFinalDocument = async (data) => {
    await API.put("/documents/final", data);
    await loadMyDocument();
    await loadHistory();
  };

  /* ================= ADMIN ACTIONS ================= */

  const approveDoc = async (id, type) => {
    await API.put(`/documents/${id}/approve`, { type });
    await loadAdminDocs();
    await loadMyDocument();
    await loadHistory();
  };

  const editInitialDoc = async (id, formData) => {
    await API.put(`/documents/${id}/initial/edit`, { formData });
    await loadMyDocument();
    await loadHistory();
    loadAdminDocs();
  };

  const editFinalDoc = async (id, finalFormData) => {
    await API.put(`/documents/${id}/final/edit`, { finalFormData });
    await loadMyDocument();
    await loadHistory();
    loadAdminDocs();
  };

  /* ================= INITIAL LOAD ================= */

  useEffect(() => {
    loadMyDocument();
    loadHistory(); // ✅ CRITICAL
  }, []);

  useEffect(() => {
  const socket = getSocket();

  const handler = (payload) => {
    loadMyDocument();
    loadHistory();

    // ✅ ONLY ADMINS CAN CALL ADMIN API
    if (user?.role === "admin") {
      loadAdminDocs();
    }
  };

  socket.on("documents-updated", handler);
  return () => socket.off("documents-updated", handler);
}, [user]);



  /* ================= PROVIDER ================= */

  return (
    <DocumentContext.Provider
      value={{
        myDocument,
        history,          // ✅ EXPOSED
        adminDocs,
        loadMyDocument,
        loadingMyDocument,
        loadHistory,
        loadAdminDocs,
        submitDocument,
        submitFinalDocument,
        approveDoc,
        editInitialDoc,
        editFinalDoc,
      }}
    >
      {children}
    </DocumentContext.Provider>
  );
}

/* ================= HOOK ================= */

export const useDocuments = () => useContext(DocumentContext);
