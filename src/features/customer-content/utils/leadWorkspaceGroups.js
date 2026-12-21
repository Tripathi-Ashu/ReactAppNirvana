import {
  leadWorkspaceGroups,
} from "../config/leadProspectorConfig";

function formatStatusLabel(status) {
  return String(status || "unknown")
    .split("-")
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

export function getWorkspaceGroups(leads = []) {
  const groups = [...leadWorkspaceGroups];

  const existingStatuses = new Set(
    groups.map((group) => group.key)
  );

  leads.forEach((lead) => {
    const status = lead.status || "unknown";

    if (!existingStatuses.has(status)) {
      groups.push({
        key: status,
        label: formatStatusLabel(status),
        headerClass: "bg-[#E2E8F0]",
      });

      existingStatuses.add(status);
    }
  });

  return groups;
}