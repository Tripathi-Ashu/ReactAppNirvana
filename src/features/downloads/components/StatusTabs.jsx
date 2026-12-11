const statuses = ["All", "In Progress", "Completed"];

export default function StatusTabs({ activeStatus, onChange, counts }) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Filter downloads by status">
      {statuses.map((status) => (
        <button key={status} type="button" role="tab" aria-selected={activeStatus === status} onClick={() => onChange(status)} className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-1 py-3 text-sm font-medium ${activeStatus === status ? "border-blue-700 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          {status}<span className={`rounded-full px-2 py-0.5 text-xs ${activeStatus === status ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{counts[status] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}
