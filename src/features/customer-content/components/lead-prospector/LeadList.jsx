import LeadCard from "./LeadCard";

export default function LeadList({
  leads = [],
  onEdit,
  onBookmark,
  onAgencyInfo,
  updatingLeadId = null,
  showEdit = true,
  maxColumns = 4,
  layout = "workspace",
  emptyMessage = "No leads available.",
}) {
  const workspaceGridClasses = {
    1: "grid-cols-1",

    2: "grid-cols-1 @min-[860px]:grid-cols-2",

    3: "grid-cols-1 @min-[860px]:grid-cols-2 @min-[1300px]:grid-cols-3",

    4: "grid-cols-1 @min-[860px]:grid-cols-2 @min-[1300px]:grid-cols-3 @min-[1740px]:grid-cols-4",
  };

  const discoveryGridClasses = {
    1: "grid-cols-1",

    2: "grid-cols-1 @min-[640px]:grid-cols-2",

    3: "grid-cols-1 @min-[640px]:grid-cols-2 @min-[1000px]:grid-cols-3",

    4: "grid-cols-1 @min-[640px]:grid-cols-2 @min-[1000px]:grid-cols-3 @min-[1400px]:grid-cols-4",
  };

  const gridClasses =
    layout === "discovery"
      ? discoveryGridClasses
      : workspaceGridClasses;

  const gridClass =
    gridClasses[maxColumns] || gridClasses[4];

  if (leads.length === 0) {
    return (
      <div className="rounded-xl py-10 text-center text-sm text-[#6B7280]">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="@container w-full min-w-0">
      <div
        className={`grid gap-5 ${
          maxColumns === 1
            ? "items-start"
            : "items-stretch"
        } ${gridClass}`}
      >
        {leads.map((lead) => (
          <LeadCard
            key={lead.id}
            lead={lead}
            onEdit={onEdit}
            onBookmark={onBookmark}
            onAgencyInfo={onAgencyInfo}
            showEdit={showEdit}
            layout={layout}
            isUpdating={updatingLeadId === lead.id}
            isBookmarkDisabled={updatingLeadId !== null}
          />
        ))}
      </div>
    </div>
  );
}