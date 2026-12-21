import { leadCategoryConfig } from "../../config/leadProspectorConfig";

function formatCategoryLabel(category) {
  return String(category || "Unknown Category")
    .split("-")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

export default function LeadCardBadge({
  category,
  categoryLabel,
}) {
  const config = leadCategoryConfig[category];

  const label =
    config?.label ||
    categoryLabel ||
    formatCategoryLabel(category);

  const badgeClass =
    config?.badgeClass ||
    "border-slate-200 bg-slate-50 text-slate-700";

  const dotClass =
    config?.dotClass || "bg-slate-500";

  return (
    <span
      className={`inline-flex w-fit items-center gap-2 rounded-full border px-2.5 py-1 text-[14px] font-medium ${badgeClass}`}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
        aria-hidden="true"
      />

      {label}
    </span>
  );
}