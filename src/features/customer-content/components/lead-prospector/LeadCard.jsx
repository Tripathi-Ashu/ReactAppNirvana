import LeadCardBadge from "./LeadCardBadge";
import LeadCardDetails from "./LeadCardDetails";
import LeadCardActions from "./LeadCardActions";
import LeadDescription from "./LeadDescription";
 
function getRecompeteIncumbent(lead) {
  const incumbent = lead.incumbent;
  if (incumbent && incumbent !== "Not Available") return incumbent;
 
  const field = lead.displayFields?.find(({ key, label }) => {
    const name = `${key || ""} ${label || ""}`
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    return name.includes("incumbent");
  });
  return field?.value;
}
 
export default function LeadCard({
  lead,
  onEdit,
  onBookmark,
  onAgencyInfo,
  showEdit = true,
  layout = "workspace",
  isUpdating = false,
  isBookmarkDisabled = false,
}) {
  const isRecompete = lead.category === "recompetes";
  const incumbent = isRecompete ? getRecompeteIncumbent(lead) : "";
 
  return (
    <article className="flex w-full min-w-0 flex-col rounded-[24px] border border-[#E5E7EB] bg-white p-3 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
 
      {/* Category and action icons */}
      <div className="flex items-center justify-between gap-x-3 gap-y-1">
        {isRecompete ? (
          <span className="inline-flex max-w-full rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-0.5 text-xs font-medium uppercase leading-4 text-[#374151]">
            {lead.noticeType || "Not Available"}
          </span>
        ) : (
          <LeadCardBadge
            category={lead.category}
            categoryLabel={lead.categoryLabel}
          />
        )}
 
        <div className="flex shrink-0 items-center gap-3">
         
          {showEdit && (
  <button
    type="button"
    aria-label="Edit lead"
    title="Edit lead"
    disabled={!onEdit}
    onClick={() => onEdit?.(lead)}
    className="text-[#9CA3AF] hover:text-[#3064E8] disabled:cursor-default"
  >
    <EditIcon />
  </button>
)}
 
          <button
  type="button"
  aria-label={
    lead.isSaved
      ? "Already added to workspace"
      : "Add to workspace"
  }
  aria-pressed={Boolean(lead.isSaved)}
  aria-busy={isUpdating}
  title={
    isUpdating
      ? "Adding to workspace..."
      : lead.isSaved
        ? "Already added to workspace"
        : "Add to workspace"
  }
  disabled={
    !onBookmark ||
    isBookmarkDisabled ||
    lead.isSaved
  }
  onClick={() => onBookmark?.(lead)}
  className={`disabled:cursor-default ${
    lead.isSaved
      ? "text-[#059669]"
      : "text-[#9CA3AF] hover:text-[#059669]"
  }`}
>
  {isUpdating ? (
    <span className="block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
  ) : (
    <BookmarkIcon
      saved={lead.isSaved}
      layout={layout}
    />
  )}
</button>
        </div>
      </div>
 
      {/* Notice type */}
      {!isRecompete && (
      <div className="mt-2.5">
        <span className="inline-flex rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-0.5 text-xs font-medium text-[#374151]">
          {lead.noticeType || "Not Available"}
        </span>
      </div>
      )}
 
   
      {/* Title and description */}
<div className="mt-2.5">
  <h3 className="line-clamp-2 min-h-[44px] text-[15px] font-bold leading-[22px] text-[#111827]">
    {lead.title}
  </h3>
 
  <LeadDescription
  description={lead.description}
  className="mt-1 line-clamp-3 min-h-[66px] cursor-default text-[15px] leading-[22px] text-[#6B7280]"
/>
</div>
 
      {/* Agency and location */}
      <div className="mb-3 mt-4 space-y-0.5 text-[15px] leading-[22px] text-[#111827]">
        <div className="flex flex-wrap items-center gap-1.5">
          <AgencyIcon />
 
          <span className="font-semibold">Agency:</span>
 
          <span>{lead.agency || "Not Available"}</span>
 
          <button
            type="button"
            aria-label="Agency information"
            title="Agency information"
            disabled={!onAgencyInfo}
            onClick={() => onAgencyInfo?.(lead)}
          >
            <InfoIcon />
          </button>
        </div>
 
        {!isRecompete && (
          <div className="flex items-center gap-1.5">
            <LocationIcon />
            <span className="font-semibold">Location:</span>
            <span>{lead.location || "Not Available"}</span>
          </div>
        )}
      </div>
 
      {incumbent && incumbent !== "Not Available" && (
        <div className="mb-3 rounded-md border border-[#FDE68A] bg-[#FFFCF1] px-3 py-2 text-sm font-medium text-[#111827]">
          <span className="font-semibold">Incumbent:</span> {incumbent}
        </div>
      )}
 
      {/* Category-specific fields */}
      <LeadCardDetails lead={lead} />
 
      {/* Due date and details link */}
      <div className="mt-auto">
  <LeadCardActions
    lead={lead}
  />
</div>
    </article>
  );
}
 
function EditIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15l-1 5h1ZM12 20h9" />
    </svg>
  );
}
 
function BookmarkIcon({ saved, layout }) {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 4h12v17l-6-4-6 4V4Z" />
 
      {saved ? (
        <path d="m9 10 2 2 4-4" />
      ) : layout === "discovery" ? (
        <path d="M12 7v6M9 10h6" />
      ) : null}
    </svg>
  );
}
function AgencyIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3 8 9-5 9 5H3ZM5 10v8m5-8v8m4-8v8m5-8v8M3 20h18" />
    </svg>
  );
}
 
function LocationIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
 
function InfoIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 11v6M12 7h.01" />
    </svg>
  );
}
 