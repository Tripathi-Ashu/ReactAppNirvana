import { Link } from "react-router";

const prospectingTools = [
  { label: "Lead Workspace", slug: "lead-workspace" },
  { label: "Find & Nurture", slug: "find-and-nurture" },
  { label: "Procurement Notices", slug: "procurement-notices" },
  { label: "SAM.GOV Leads", slug: "sam.gov-leads" },
  { label: "Re-Competes", slug: "recompetes" },
];

export default function LeadProspectorCard({ description, selectedClient }) {
  const clientCode =
    selectedClient?.accountExternalReferenceCode ||
    selectedClient?.externalReferenceCode ||
    selectedClient?.id ||
    "";
  const query = clientCode
    ? `?accountExternalReferenceCode=${encodeURIComponent(clientCode)}`
    : "";

  return (
    <article className="mb-0 h-full rounded-xl border border-[#DEE2E6] bg-white shadow-none">
      <div className="px-6 py-4">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:h-[52px] sm:w-[52px]">
            <TargetIcon />
          </span>
          <div className="min-w-0 pt-0.5">
            <h3 className="text-[20px] font-semibold leading-7 text-[#374151]">Lead Prospector</h3>
            <p className="mt-1 max-w-[520px] text-base leading-6 text-[#4B5563]">{description}</p>
          </div>
        </div>
        <ul className="mt-5 rounded-xl border border-[#DEE2E6] px-6 py-4">
          {prospectingTools.map((item) => (
            <li key={item.slug} className="m-0 px-0 py-1 text-sm font-medium leading-5 text-slate-900">
              <Link
                to={`/${item.slug}${query}`}
                className="group flex w-full items-center gap-2 text-inherit no-underline transition-colors hover:text-[#3064E8] focus-visible:text-[#3064E8] focus-visible:outline-none"
              >
                {item.label}
                <span className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
                  <ArrowIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="none">
      <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TargetIcon() {
  return (
    <svg aria-hidden="true" className="h-7 w-7" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="8.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="14" cy="14" r="3" stroke="currentColor" strokeWidth="2" />
      <path d="M14 2.5v3m0 17v3m11.5-11.5h-3m-17 0h-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
