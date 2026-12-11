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
    <div className="px-[30px] pb-6 pt-3">
      <div className="mb-3 flex items-start justify-between">
        <AccountTypeSwitch value={type} onChange={(t) => { setParams({ type: t }); setPage(1); }} />
        <Link to="/accounts/new"
          className="flex h-[41px] w-[160px] items-center justify-center gap-2 rounded-lg border border-gray-300 text-[14px] font-semibold text-gray-700 shadow-md">
          <span className="text-[22px] font-normal">+</span> Add New Client
        </Link>
      </div>

      <div className="bg-[#fafafa] px-[30px]">
        <div className="flex h-10 items-center justify-between text-[14px] text-gray-600">
          <span>Showing {from} to {to} of {total} entries</span>
          <Pagination page={current} totalPages={totalPages} onChange={setPage} />
        </div>

        {isPending && <p className="p-4">Loading...</p>}
        {isError && <p className="p-4 text-red-600">Could not load accounts: {error.message}</p>}
        {remove.isError && <p className="p-3 text-red-600">Delete failed: {remove.error.message}</p>}
        {toggle.isError && <p className="p-3 text-red-600">Status update failed: {toggle.error.message}</p>}
        {data && (
          <AccountsTable
            rows={data.items}
            onDelete={(row) => window.confirm(`Delete ${row.customerName}?`) && remove.mutate(row.id)}
            onToggle={(row) =>
              window.confirm(`${row.active ? "Deactivate" : "Activate"} ${row.customerName}?`) && toggle.mutate(row.id)}
          />
        )}

        <div className="grid h-10 grid-cols-3 items-center text-[14px] text-gray-700">
          <label className="flex items-center gap-1">
            Show:
            <select className={box} value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {[10, 20, 50].map((n) => <option key={n}>{n}</option>)}
            </select>
            Entries
          </label>
          <form onSubmit={jump} className="flex items-center justify-center">
            <span className="mr-1">Jump To:</span>
            <input key={current} name="page" defaultValue={current} className={`${box} w-[50px] rounded-r-none`} />
            <button type="submit" className={`${box} cursor-pointer rounded-l-none border-l-0`}>Go »</button>
          </form>
          <div className="justify-self-end">
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        </div>
      </div>
    </div>
  );
}
