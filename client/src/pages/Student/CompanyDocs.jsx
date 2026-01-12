import { useState } from "react";
import ToggleTabs from "../../components/ToggleTabs";
import StudentDocuments from "./StudentDocuments";
import CompanyList from "./CompanyList";

// CompanyDocs.jsx
export default function CompanyDocs() {
  const [tab, setTab] = useState("docs");

  return (
    <>
      <ToggleTabs
        tabs={[
          { key: "docs", label: "My Documents" },
          { key: "companies", label: "Company List" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "docs" && <StudentDocuments goToCompanies={() => setTab("companies")} />}
      {tab === "companies" && <CompanyList />}
    </>
  );
}
