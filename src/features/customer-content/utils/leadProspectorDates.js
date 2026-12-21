import { getLeadNoticeConfig } from "../config/leadProspectorConfig";

const RECOMPETE_EXPIRY_FIELDS = new Set([
  "expirationdate",
  "expiration",
  "expirydate",
  "expiry",
  "expires",
  "expiresat",
  "expireson",
  "enddate",
  "contractexpirationdate",
  "contractenddate",
  "potentialenddate",
  "periodofperformanceenddate",
]);

function getDisplayExpiryDate(lead) {
  if (!Array.isArray(lead.displayFields)) return null;

  const field = lead.displayFields.find(({ key, label }) => {
    return [key, label].some((value) =>
      RECOMPETE_EXPIRY_FIELDS.has(
        String(value || "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "")
      )
    );
  });

  return field?.value ?? null;
}

function firstValidDate(values) {
  return (
    values.find(
      (value) =>
        value !== null &&
        value !== undefined &&
        String(value).trim() !== "" &&
        Number.isFinite(Date.parse(value))
    ) ?? null
  );
}

export function getLeadCardDate(lead) {
  if (lead.category === "recompetes") {
    return firstValidDate([
      lead.expirationDate,
      getDisplayExpiryDate(lead),
      lead.responseDueDate,
    ]);
  }

  const dateKey =
    getLeadNoticeConfig(lead)?.dateKey || "responseDueDate";

  return firstValidDate([lead[dateKey]]);
}
