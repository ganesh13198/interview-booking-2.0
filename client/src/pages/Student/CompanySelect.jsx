import { useCompany } from "../context/CompanyContext";

export default function CompanySelect() {
  const { companies, myCompany, selectCompany } = useCompany();

  if (myCompany) {
    return <h2>Selected Company: {myCompany.name}</h2>;
  }

  return (
    <div className="grid gap-4">
      {companies.map(c => (
        <div key={c._id} className="p-4 bg-slate-800">
          <h3>{c.name}</h3>
          <p>{c.location}</p>
          <a href={c.website} target="_blank">{c.website}</a>
          <button onClick={() => selectCompany(c._id)}>
            Select
          </button>
        </div>
      ))}
    </div>
  );
}
