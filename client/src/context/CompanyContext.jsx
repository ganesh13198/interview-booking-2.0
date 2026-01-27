import { createContext, useContext, useEffect, useState } from "react";
import API from "../services/api";
import { getSocket } from "../socket";

const CompanyContext = createContext();

export function CompanyProvider({ children }) {
  const [companies, setCompanies] = useState([]);
  const [tempCompany, setTempCompany] = useState(null);

  async function loadCompanies(companyType) {
    const res = await API.get(
      companyType
        ? `/companies?companyType=${companyType}`
        : "/companies"
    );
    setCompanies(res.data);
  }


  // ✅ TEMP (frontend only)
  function selectTempCompany(company) {
    setTempCompany(company);
  }

  // ✅ REAL selection (backend)
  async function selectCompany(companyId) {
    await API.post("/companies/select", { companyId });
  }

  function clearTempCompany() {
    setTempCompany(null);
  }

  useEffect(() => {
    loadCompanies(); // initial load (no filter)

    const socket = getSocket();
    const handler = () => {
      loadCompanies();
    };

    socket.on("documents-updated", handler);
    return () => socket.off("documents-updated", handler);
  }, []);


  return (
    <CompanyContext.Provider
      value={{
        companies,
        tempCompany,
        loadCompanies,     
        selectTempCompany,
        clearTempCompany,
        selectCompany,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export const useCompany = () => useContext(CompanyContext);
