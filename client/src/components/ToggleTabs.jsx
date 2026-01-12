export default function ToggleTabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-3">
      {tabs.map(t => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`px-5 py-2 rounded-xl ${
            active === t.key
              ? "bg-cyan-600"
              : "bg-slate-700"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
