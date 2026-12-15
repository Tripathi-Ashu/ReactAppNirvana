import { useMemo, useState } from "react";

const roles = [
  "Account Executive",
  "Analytics Administrator",
  "Basic",
  "Commerce Admin",
  "Customer Success",
  "GOVCON360 Admin",
  "GOVCON360 Client Admin",
  "GOVCON360 User",
  "Guest",
  "Marketing",
  "Owner",
  "Portal Content Reviewer",
  "Power User",
  "Premium",
  "Publications User",
  "Site Content Reviewer",
  "Site Member",
  "Supplier",
  "User",
];
const permissions = ["Delete", "Permissions", "Update", "View"];

export default function PermissionsDialog({ initialPermissions, onCancel, onSave }) {
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState(() => new Set(
    initialPermissions ?? ["Owner:Delete", "Owner:Permissions", "Owner:Update", "Owner:View"],
  ));

  const filteredRoles = useMemo(
    () => roles.filter((role) => role.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );

  function togglePermission(role, permission) {
    const key = `${role}:${permission}`;
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 p-2 sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="permissions-title"
        className="mx-auto flex h-full max-w-[1780px] flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-5">
          <h2 id="permissions-title" className="text-2xl font-semibold text-slate-600">Permissions</h2>
          <button type="button" onClick={onCancel} aria-label="Close permissions" className="text-4xl leading-none text-slate-800">×</button>
        </header>

        <div className="shrink-0 px-6 py-4">
          <label className="relative block">
            <span className="sr-only">Search roles</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for"
              className="h-[60px] w-full rounded-md border border-slate-200 bg-slate-100 px-6 pr-14 text-lg text-slate-700 outline-none focus:border-blue-500"
            />
            <svg className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 5 5" />
            </svg>
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-5 pb-4">
          <table className="w-full min-w-[700px] border-collapse text-left text-slate-700">
            <thead className="sticky top-0 z-10 bg-white">
              <tr className="h-14 border-b border-slate-200 text-lg text-slate-500">
                <th className="w-1/3 px-6 font-medium">Role</th>
                {permissions.map((permission) => (
                  <th key={permission} className="border border-slate-200 px-4 text-center font-medium">{permission}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRoles.map((role, index) => (
                <tr key={role} className={`h-[68px] border-b border-slate-200 ${index % 2 === 0 ? "bg-slate-50" : "bg-white"}`}>
                  <th scope="row" className="px-6 text-left text-lg font-medium">
                    <svg className="mr-3 inline-block align-middle" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <circle cx="12" cy="7" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0H4Z" />
                    </svg>
                    {role}
                  </th>
                  {permissions.map((permission) => {
                    const key = `${role}:${permission}`;
                    return (
                      <td key={permission} className="border-x border-slate-200 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${permission} permission for ${role}`}
                          checked={checked.has(key)}
                          onChange={() => togglePermission(role, permission)}
                          className="h-5 w-5 accent-blue-600"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="flex shrink-0 justify-end gap-3 border-t border-slate-200 px-6 py-4">
          <button type="button" onClick={onCancel} className="rounded-md border border-slate-300 px-6 py-3 font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={() => onSave(Array.from(checked))} className="rounded-md bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">Save</button>
        </footer>
      </section>
    </div>
  );
}
