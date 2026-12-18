import { Link } from "react-router";
 
const spendInsights = [
  { label: "Awards", slug: "awards" },
  { label: "Solicitations", slug: "solicitations" },
  { label: "Contracts", slug: "contracts" },
  { label: "Vehicles", slug: "vehicles" },
];
 
const entities = [
  { label: "Vendors", slug: "vendors" },
  { label: "Agencies", slug: "agencies" },
  { label: "Offices", slug: "offices" },
  { label: "People", slug: "people", disabled: true },
];
 
export default function MarketIntelCard({ description, selectedClient }) {
  const clientCode =
    selectedClient?.accountExternalReferenceCode ||
    selectedClient?.externalReferenceCode ||
    selectedClient?.id ||
    "";
 
  return (
    <article className="mb-0 h-full rounded-xl border border-[#DEE2E6] bg-white shadow-none">
      <div className="px-6 py-4">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:h-[52px] sm:w-[52px]">
            <MarketIcon />
          </span>
          <div className="min-w-0 pt-0.5">
            <h3 className="text-[20px] font-semibold leading-7 text-[#374151]">Market Intel</h3>
            <p className="mt-1 text-base leading-6 text-[#4B5563]">{description}</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <CategoryPanel
            title="Spend Insights"
            description="See the bigger picture."
            items={spendInsights}
            clientCode={clientCode}
          />
          <CategoryPanel
            title="Entities"
            description="Understand who's involved."
            items={entities}
            clientCode={clientCode}
          />
        </div>
      </div>
    </article>
  );
}
 
function CategoryPanel({ title, description, items, clientCode }) {
  const query = clientCode
    ? `?accountExternalReferenceCode=${encodeURIComponent(clientCode)}`
    : "";
 
  return (
    <section className="rounded-xl border border-[#DEE2E6]">
      <div className="px-6 py-4">
        <h4 className="text-base font-semibold leading-6 text-slate-700 sm:text-lg">{title}</h4>
        <p className="text-base leading-6 text-[#4B5563]">{description}</p>
        <ul className="mt-3">
          {items.map((item) => (
            <li key={item.slug} className="m-0 px-0 py-1 text-sm font-medium leading-5 text-slate-900">
              {item.disabled ? (
                <span
                  aria-disabled="true"
                  className="flex w-full cursor-not-allowed select-none items-center gap-2 text-slate-400"
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={`/data/${item.slug}${query}`}
                  className="group flex w-full items-center gap-2 text-inherit no-underline transition-colors hover:text-[#3064E8] focus-visible:text-[#3064E8] focus-visible:outline-none"
                >
                  {item.label}
                  <span
                    className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden="true"
                  >
                    <ArrowIcon />
                  </span>
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
 
function ArrowIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 20 20" fill="none">
      <path d="M3.5 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
 
function MarketIcon() {
  return (
    <svg aria-hidden="true" className="h-7 w-7" viewBox="0 0 28 28" fill="none">
      <path d="M4.5 22.5V12h5v10.5m4 0V5.5h5v17m4 0v-13h5v13H3" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
 