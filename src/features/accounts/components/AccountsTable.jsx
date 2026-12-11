import { Link } from "react-router";

const columns = [
  { label: "Actions", width: 131 },
  { label: "Customer Name", width: 220, key: "customerName" },
  { label: "Account Executive", width: 190, key: "accountExecutive" },
  { label: "Customer Success", width: 200, key: "customerSuccess" },
  { label: "Customer POC", width: 180, key: "customerPoc" },
  { label: "UEI", width: 160, key: "uei" },
  { label: "Cage Code", width: 150, key: "cageCode" },
  { label: "Primary NAICS", width: 150, key: "primaryNaics" },
];

function Icon({ children }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export default function AccountsTable({ rows, onDelete, onToggle }) {
  return (
    <div className="h-[540px] overflow-auto border border-gray-200 border-b-gray-400 bg-white">
      <table className="w-full min-w-[1381px] table-fixed border-collapse text-left text-[14px] text-[#111827]">
        <colgroup>
          {columns.map((c) => <col key={c.label} style={{ width: c.width }} />)}
        </colgroup>
        <thead className="sticky top-0 bg-[#e0eeff]">
          <tr className="h-[37px]">
            {columns.map((c) => <th key={c.label} className="px-[11px] font-semibold">{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} className="p-4 text-gray-500">No records found</td></tr>
          )}
          {rows.map((row) => (
            <tr key={row.id} className="h-[29px] border-b border-gray-200">
              <td className="px-[11px]">
                <div className="flex items-center gap-[17px]">
                  <Link to={`/accounts/${row.id}/edit`} title="Edit">
                    <Icon>
                      <path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6" />
                      <path d="M18 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z" />
                    </Icon>
                  </Link>
                  <button type="button" title="Delete" className="cursor-pointer" onClick={() => onDelete(row)}>
                    <Icon><path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 5v6m4-6v6" /></Icon>
                  </button>
                  <button type="button" title={row.active ? "Deactivate" : "Activate"}
                    className={`cursor-pointer ${row.active ? "" : "text-red-600"}`} onClick={() => onToggle(row)}>
                    <Icon>
                      <circle cx="9" cy="7" r="4" />
                      <path d="M2 21a7 7 0 0 1 12-5m3 1 5 5m0-5-5 5" />
                    </Icon>
                  </button>
                </div>
              </td>
              {columns.slice(1).map((c) => (
                <td key={c.key} className="truncate px-[11px]" title={row[c.key]}>
                  {c.key === "customerName" ? (
                    <Link to={`/accounts/${row.id}/edit`} className="underline underline-offset-2">{row[c.key]}</Link>
                  ) : (
                    row[c.key] || "--"
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
