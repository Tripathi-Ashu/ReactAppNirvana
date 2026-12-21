import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteAccount, getAccounts, toggleAccountStatus } from "../api/accountsApi";
import AccountTypeSwitch from "../components/AccountTypeSwitch";
import AccountsTable from "../components/AccountsTable";
import Pagination from "../components/Pagination";

const box = "h-[26px] rounded border border-gray-300 bg-[#eff6ff] px-2";

export default function AccountsList() {
  const [params, setParams] = useSearchParams();
  const type = params.get("type") === "B2C" ? "B2C" : "B2B";
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const queryClient = useQueryClient();

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["accounts", type, page, pageSize],
    queryFn: () => getAccounts({ type, page, pageSize }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["accounts"] });
  const remove = useMutation({ mutationFn: deleteAccount, onSuccess: refresh });
  const toggle = useMutation({ mutationFn: toggleAccountStatus, onSuccess: refresh });

  const total = data?.total ?? 0;
  const current = data?.page ?? 1;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (current - 1) * pageSize + 1 : 0;
  const to = Math.min(current * pageSize, total);

  const jump = (e) => {
    e.preventDefault();
    const value = Number(new FormData(e.target).get("page")) || 1;
    setPage(Math.min(Math.max(1, Math.trunc(value)), totalPages));
  };

  return (
    <div className="px-3 pb-6 pt-3 sm:px-[30px]">
      <div className="mb-3 flex flex-col items-start justify-between gap-3 sm:flex-row">
        <AccountTypeSwitch value={type} onChange={(t) => { setParams({ type: t }); setPage(1); }} />
        <Link to={`/accounts/new?type=${type}`}
          className="flex h-[41px] w-full items-center justify-center gap-2 rounded-lg border border-gray-300 text-[14px] font-semibold text-gray-700 shadow-md sm:w-[160px]">
          <span className="text-[22px] font-normal">+</span> Add New Client
        </Link>
      </div>

      <div className="bg-[#fafafa] px-3 sm:px-[30px]">
        <div className="flex min-h-10 flex-col items-start justify-between gap-2 py-2 text-[14px] text-gray-600 sm:h-10 sm:flex-row sm:items-center sm:py-0">
          <span>Showing {from} to {to} of {total} entries</span>
          <Pagination page={current} totalPages={totalPages} onChange={setPage} />
        </div>

        {isPending && <p className="p-4">Loading...</p>}
        {isError && <p className="p-4 text-red-600">Could not load accounts: {error.message}</p>}
        {remove.isError && <p className="p-3 text-red-600">Delete failed: {remove.error.message}</p>}
        {toggle.isError && !statusTarget && <p className="p-3 text-red-600">Status update failed: {toggle.error.message}</p>}
        {data && (
          <AccountsTable
            rows={data.items}
            onDelete={setDeleteTarget}
            onToggle={(row) => { toggle.reset(); setStatusTarget(row); }}
          />
        )}

        <div className="grid grid-cols-1 items-start gap-3 py-3 text-[14px] text-gray-700 sm:h-10 sm:grid-cols-3 sm:items-center sm:gap-0 sm:py-0">
          <label className="flex items-center gap-1">
            Show:
            <select className={box} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
            </select>
            Entries
          </label>
          <form onSubmit={jump} className="flex items-center justify-start sm:justify-center">
            <span className="mr-1">Jump To:</span>
            <input key={current} name="page" defaultValue={current} className={`${box} w-[50px] rounded-r-none`} />
            <button type="submit" className={`${box} cursor-pointer rounded-l-none border-l-0`}>Go »</button>
          </form>
          <div className="justify-self-start sm:justify-self-end">
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        </div>
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setDeleteTarget(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="delete-client-title" aria-describedby="delete-client-description"
            className="w-full max-w-[440px] rounded-2xl bg-white px-6 py-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 id="delete-client-title" className="text-[20px] font-semibold text-[#111827]">Delete Client</h2>
              <button type="button" aria-label="Close delete dialog" onClick={() => setDeleteTarget(null)} className="cursor-pointer text-[24px] leading-6 text-[#111827]">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <p id="delete-client-description" className="mt-2 text-[15px] text-gray-600">
              Are you sure you want to delete {deleteTarget.customerName || "this client"}?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} className="h-10 rounded-lg bg-[#e5f0ff] px-5 font-semibold text-[#111827]">
                Cancel
              </button>
              <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(deleteTarget.id, { onSettled: () => setDeleteTarget(null) })}
                className="h-10 rounded-lg bg-[#e00034] px-5 font-semibold text-white shadow-md disabled:opacity-60">
                {remove.isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </section>
        </div>
      )}

      {statusTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !toggle.isPending) setStatusTarget(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="status-client-title" aria-describedby="status-client-description"
            className="w-full max-w-[440px] rounded-2xl bg-white px-6 py-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 id="status-client-title" className="text-[20px] font-semibold text-[#111827]">
                {statusTarget.active ? "Deactivate Client" : "Activate Client"}
              </h2>
              <button type="button" aria-label="Close status confirmation" disabled={toggle.isPending}
                onClick={() => setStatusTarget(null)} className="cursor-pointer text-[24px] leading-6 text-gray-700 disabled:cursor-not-allowed">
                ×
              </button>
            </div>
            <p id="status-client-description" className="mt-2 text-[15px] text-gray-600">
              Are you sure you want to {statusTarget.active ? "deactivate" : "activate"} {statusTarget.customerName || "this client"}?
            </p>
            {toggle.isError && <p role="alert" className="mt-3 text-sm text-red-600">Status update failed: {toggle.error.message}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" disabled={toggle.isPending} onClick={() => setStatusTarget(null)}
                className="h-10 rounded-lg bg-[#e5f0ff] px-5 font-semibold text-[#111827] disabled:opacity-60">
                Cancel
              </button>
              <button type="button" disabled={toggle.isPending}
                onClick={() => toggle.mutate(statusTarget.id, { onSuccess: () => setStatusTarget(null) })}
                className={`h-10 rounded-lg px-5 font-semibold text-white shadow-md disabled:cursor-wait disabled:opacity-60 ${statusTarget.active ? "bg-[#e00034]" : "bg-[#2f63e8]"}`}>
                {toggle.isPending ? "Updating..." : statusTarget.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
