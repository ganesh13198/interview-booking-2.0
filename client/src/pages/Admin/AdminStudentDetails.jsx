// client/src/pages/AdminStudentDetails.jsx
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../../services/api";


export default function AdminStudentDetails() {
  const { id } = useParams();
  const [doc, setDoc] = useState(null);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const res = await API.get(`/companies/student/${id}`);
    setDocuments(res.data);
    setDoc(res.data[0]); // ✅ latest document
  }


  if (!doc) return null;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-cyan-300">
        {doc.student.name}
      </h2>

      <p className="text-sm text-slate-400">
        Company: {doc.company.name}
      </p>

      <Section title="Initial Documents">
        <pre className="text-xs bg-slate-800 p-4 rounded">
          {JSON.stringify(doc.formData, null, 2)}
        </pre>
      </Section>

      {doc.finalFormData && Object.keys(doc.finalFormData).length > 0 && (
        <Section title="Final Documents">
          <pre className="text-xs bg-slate-800 p-4 rounded">
            {JSON.stringify(doc.finalFormData, null, 2)}
          </pre>
        </Section>
      )}
      {/* ================= DOCUMENT HISTORY ================= */}
      <Section title="Document History">
        <div className="space-y-4 mt-6">
          {documents.map((docItem, i) => (
            <div
              key={docItem._id}
              className={`p-4 rounded-xl border ${docItem.status === "RESET"
                  ? "border-red-500 bg-red-900/20"
                  : docItem.status === "COMPLETED"
                    ? "border-green-500 bg-green-900/20"
                    : "border-cyan-500 bg-cyan-900/20"
                }`}
            >
              <p className="font-semibold">
                Attempt #{documents.length - i}
              </p>

              <p>Status: {docItem.status}</p>
              <p>Company: {docItem.company?.name || "—"}</p>
              <p>
                Created:{" "}
                {new Date(docItem.createdAt).toLocaleDateString()}
              </p>

              {docItem.resetReason && (
                <p className="text-red-400">
                  Reset Reason: {docItem.resetReason}
                </p>
              )}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-slate-800 rounded-xl p-4">
      <h3 className="font-semibold text-cyan-300 mb-3">{title}</h3>
      {children}
    </div>
  );
}
