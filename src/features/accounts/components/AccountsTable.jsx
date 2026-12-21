import { Link } from "react-router";
import { useState } from "react";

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

function Icon({ children, size = 19 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export default function AccountsTable({ rows, onDelete, onToggle }) {
  const [copiedKey, setCopiedKey] = useState("");
  const [copyNotice, setCopyNotice] = useState("");

  const copyToClipboard = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setCopyNotice(key.endsWith("-link") ? "Link copied successfully" : "Copied successfully");
      window.setTimeout(() => setCopiedKey(""), 1400);
      window.setTimeout(() => setCopyNotice(""), 1800);
    } catch {
      setCopiedKey("");
    }
  };

  return (
    <div className="h-[min(540px,65vh)] min-h-[160px] max-w-full overflow-auto border border-gray-200 border-b-gray-400 bg-white sm:h-[540px]">
      <table className="w-full min-w-[1381px] table-fixed border-collapse text-left text-[14px] text-[#111827]">
        <colgroup>
          {columns.map((c) => <col key={c.label} style={{ width: c.width }} />)}
        </colgroup>
        <thead className="sticky top-0 z-10 bg-[#e0eeff]">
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
                  <Link to={`/accounts/${row.id}/edit?type=${row.accountType}`} title="Edit"
                    className="inline-flex rounded-sm text-[#1f2937] transition-colors duration-150 hover:text-emerald-600">
                    <Icon>
                      <path d="M11 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-6" />
                      <path d="M18 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z" />
                    </Icon>
                  </Link>
                  <button type="button" title="Delete"
                    className="inline-flex cursor-pointer rounded-sm text-[#1f2937] transition-colors duration-150 hover:text-emerald-600"
                    onClick={() => onDelete(row)}>
                    <Icon><path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 5v6m4-6v6" /></Icon>
                  </button>
                  <button type="button" title={row.active ? "Deactivate" : "Activate"}
                    className={`inline-flex cursor-pointer rounded-sm transition-colors duration-150 hover:text-emerald-600 ${row.active ? "text-[#1f2937]" : "text-red-600"}`}
                    onClick={() => onToggle(row)}>
                    <Icon>
                      <circle cx="9" cy="7" r="4" />
                      <path d="M2 21a7 7 0 0 1 12-5m3 1 5 5m0-5-5 5" />
                    </Icon>
                  </button>
                </div>
              </td>
              {columns.slice(1).map((c) => (
                <td key={c.key} className="px-[11px]" title={row[c.key]}>
                  {c.key === "customerName" ? (
                    <div className="group flex min-w-0 items-center gap-2">
                      <Link to={`/accounts/${row.id}/edit?type=${row.accountType}`} className="min-w-0 truncate underline underline-offset-2">
                        {row[c.key]}
                      </Link>
                      <span className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <button type="button" title={copiedKey === `${row.id}-name` ? "Copied name" : "Copy customer name"}
                          aria-label="Copy customer name" onClick={() => copyToClipboard(row.customerName || "", `${row.id}-name`)}
                          className="rounded p-0.5 text-[#64748b] transition-colors hover:bg-[#eaf2ff] hover:text-[#2f63e8]">
                          {copiedKey === `${row.id}-name` ? (
                            <Icon size={16}><path d="m5 12 4 4L19 6" /></Icon>
                          ) : (
                            <Icon size={16}><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></Icon>
                          )}
                        </button>
                        <button type="button" title={copiedKey === `${row.id}-link` ? "Copied link" : "Copy client link"}
                          aria-label="Copy client link" onClick={() => copyToClipboard(`${window.location.origin}/accounts/${encodeURIComponent(row.id)}/edit`, `${row.id}-link`)}
                          className="rounded p-0.5 text-[#64748b] transition-colors hover:bg-[#eaf2ff] hover:text-[#2f63e8]">
                          {copiedKey === `${row.id}-link` ? (
                            <Icon size={16}><path d="m5 12 4 4L19 6" /></Icon>
                          ) : (
                            <Icon size={16}><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.72" /><path d="M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.72-1.72" /></Icon>
                          )}
                        </button>
                      </span>
                    </div>
                  ) : (
                    row[c.key] || "--"
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {copyNotice && (
        <div role="status" aria-live="polite"
          className="fixed bottom-[56px] left-5 z-50 flex w-fit max-w-[260px] items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 shadow-lg">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Icon><path d="m5 12 4 4L19 6" /></Icon>
          </span>
          <span>{copyNotice}</span>
        </div>
      )}
    </div>
  );
}
