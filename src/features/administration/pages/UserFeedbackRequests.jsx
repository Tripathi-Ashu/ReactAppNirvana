import { useMemo, useState } from "react";
import { Link } from "react-router";
import RequestActionsMenu from "../components/RequestActionsMenu";
import useRequestActions from "../hooks/useRequestActions";

const feedbackRequests = [
  {
    id: "535043",
    firstName: "Jeff",
    lastName: "Verkon",
    email: "shubham.arora@thenirvanalab.com",
    company: "ASPONTE TECHNOLOGY INC",
    phone: "",
    message: "Testing user Feedback",
    status: "Pending",
    createDate: "Nov 16, 2026, 5:46 PM",
    externalReferenceCode: "1ed6ff45-3711-7725-bfce-52e5c61748b2",
    siteId: "136788",
    instanceId: "10079834116599",
    modifiedDate: "11/16/2026",
  },
];

function SortIcon() {
  return (
    <span className="ml-2 inline-flex align-middle text-[#8bb0df]" aria-hidden="true">
      <svg width="10" height="13" viewBox="0 0 10 13" fill="none">
        <path d="M5 0 9 5H1l4-5Zm0 13L1 8h8l-4 5Z" fill="currentColor" />
      </svg>
    </span>
  );
}

export default function UserFeedbackRequests() {
  const [query, setQuery] = useState("");
  const { requests, openMenu, toggleMenu, viewRequest, askToDelete, openPermissions, dialogs } =
    useRequestActions("user-feedback", feedbackRequests);

  const filteredRequests = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return requests;

    return requests.filter((request) =>
      [
        request.id,
        request.firstName,
        request.lastName,
        request.email,
        request.company,
        request.phone,
        request.message,
        request.status,
        request.createDate,
        request.siteId,
        request.instanceId,
      ].join(" ").toLowerCase().includes(normalizedQuery),
    );
  }, [query, requests]);

  return (
    <section className="min-h-[calc(100vh-184px)] bg-white">
      <div className="border-b border-slate-200 px-[16px] py-[12px]">
        <div className="mx-auto flex h-[52px] max-w-[1248px] items-center gap-[16px]">
          <label className="relative flex-1">
            <span className="sr-only">Search user feedback requests</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              className="h-[52px] w-full rounded-[6px] border border-slate-300 px-[18px] pr-[60px] text-[18px] text-slate-700 outline-none placeholder:text-[#8ca0b9] focus:border-[#3064e8]"
            />
            <svg className="absolute right-[24px] top-1/2 -translate-y-1/2 text-[#587696]" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
          </label>
          <Link
            to="/administration/user-feedback-requests/add-user-feedback-request"
            aria-label="Add user feedback request"
            className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[6px] bg-[#2463eb] text-white shadow-sm hover:bg-[#1d4ed8]"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
      </div>

      <div className="px-[16px] pt-[16px]">
        <div className="mx-auto w-full max-w-[1248px]">
          <div className="overflow-x-auto rounded-[6px] border border-slate-200">
            <table className="w-full min-w-[1680px] border-collapse text-left">
              <thead className="bg-[#E0EEFF]">
                <tr className="h-[52px] border-b border-slate-200 text-[15px] font-bold text-[#1d3557]">
                  <th className="w-[7%] border-r border-slate-200 px-[10px] py-[4px]">ID <SortIcon /></th>
                  <th className="w-[9%] border-r border-slate-200 px-[10px] py-[4px]">First Name <SortIcon /></th>
                  <th className="w-[9%] border-r border-slate-200 px-[10px] py-[4px]">Last Name <SortIcon /></th>
                  <th className="w-[16%] border-r border-slate-200 px-[10px] py-[4px]">Email Address <SortIcon /></th>
                  <th className="w-[16%] border-r border-slate-200 px-[10px] py-[4px]">Company Name <SortIcon /></th>
                  <th className="w-[12%] border-r border-slate-200 px-[10px] py-[4px]">Phone Number <SortIcon /></th>
                  <th className="w-[14%] border-r border-slate-200 px-[10px] py-[4px]">Message <SortIcon /></th>
                  <th className="w-[11%] border-r border-slate-200 px-[10px] py-[4px]">Application Status <SortIcon /></th>
                  <th className="w-[14%] border-r border-slate-200 px-[10px] py-[4px]">Create Date <SortIcon /></th>
                  <th className="w-[8%] border-r border-slate-200 px-[10px] py-[4px]">Site Id <SortIcon /></th>
                  <th className="w-[12%] border-r border-slate-200 px-[10px] py-[4px]">Instance Id <SortIcon /></th>
                  <th className="w-[48px] px-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="text-[16px] text-[#2e4767]">
                {filteredRequests.map((request) => (
                  <tr key={request.id} className="h-[34px] border-b border-slate-200 last:border-b-0">
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle underline">{request.id}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.firstName}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.lastName}</td>
                    <td className="h-[34px] max-w-[220px] truncate border-r border-slate-200 px-[10px] py-[4px] align-middle" title={request.email}>{request.email}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.company}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.phone}</td>
                    <td className="h-[34px] max-w-[220px] truncate border-r border-slate-200 px-[10px] py-[4px] align-middle" title={request.message}>{request.message}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.status}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.createDate}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.siteId}</td>
                    <td className="h-[34px] border-r border-slate-200 px-[10px] py-[4px] align-middle">{request.instanceId}</td>
                    <td className="relative px-3 text-center">
                      <RequestActionsMenu
                        isOpen={openMenu === request.id}
                        onToggle={() => toggleMenu(request.id)}
                        onView={() => viewRequest(request)}
                        onDelete={() => askToDelete(request)}
                        onPermissions={() => openPermissions(request)}
                        label={`feedback ${request.id}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-[30px] flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-[#47658a] sm:gap-8">
              <button type="button" className="flex items-center gap-2 rounded px-1 py-1 font-semibold">
                20 Items
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2.5">
                  <path d="m7 10 5 5 5-5" />
                </svg>
              </button>
              <span>Showing 1 to {filteredRequests.length} of {filteredRequests.length} entries.</span>
            </div>
            <div className="flex gap-2 self-end sm:self-auto">
              <button type="button" aria-label="Previous page" className="grid h-[48px] w-[78px] place-items-center rounded-[5px] border border-slate-200 text-[#aebbd0]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m15 18-6-6 6-6" /></svg>
              </button>
              <button type="button" aria-current="page" className="h-[48px] w-[48px] rounded-[5px] bg-[#2463eb] text-[16px] font-semibold text-white">1</button>
              <button type="button" aria-label="Next page" className="grid h-[48px] w-[78px] place-items-center rounded-[5px] border border-slate-200 text-[#aebbd0]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6" /></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      {dialogs}
    </section>
  );
}
