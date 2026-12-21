import { Link } from "react-router";

export default function LeadPageHeader({
  title,
  description,
  customerName,
  actionLabel,
  actionTo,
  breadcrumbLabel,
  actions,
}) {
  return (
    <header className="border-b border-[#E5E7EB] bg-white px-4 pb-8 pt-3 sm:px-8">

      {/* Breadcrumb and customer name */}
      <div className="flex flex-wrap items-center justify-between gap-3">

        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[15px]"
        >
          <Link
            to="/customer-content"
            className="text-[#4B5563] hover:text-[#3064E8] hover:underline"
          >
            Customer Content
          </Link>

          <ChevronIcon />

          <span
            aria-current="page"
            className="font-semibold text-[#111827]"
          >
            {breadcrumbLabel || title}
          </span>
        </nav>

        {customerName && (
          <span className="rounded-full border border-[#BFDEED] bg-[#EFF8FC] px-3 py-1.5 text-[15px] font-medium text-[#1559AD]">
            Customer : {customerName}
          </span>
        )}
      </div>

      {/* Heading and action button */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">

        <div className="min-w-0">
          <h1 className="text-[30px] font-bold leading-[40px] text-[#111827]">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-base leading-6 text-[#4B5563]">
              {description}
            </p>
          )}
        </div>

        {actions ? (
  <div className="flex flex-wrap items-center gap-3">
    {actions}
  </div>
) : (
  actionLabel &&
  actionTo && (
    <Link
      to={actionTo}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD600] px-5 py-3 text-sm font-semibold text-[#111827] shadow-md transition-colors hover:bg-[#F2C900] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <SearchIcon />
      {actionLabel}
    </Link>
  )
)}

      </div>
    </header>
  );
}

function ChevronIcon() {
  return (
    <svg
      className="h-4 w-4 text-[#6B7280]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}