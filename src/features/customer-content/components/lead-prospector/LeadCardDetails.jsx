import {
  leadCategoryConfig,
  getLeadNoticeConfig,
} from "../../config/leadProspectorConfig";
 
function formatValue(value, field) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return field.fallback || "--";
  }
 
  if (
    field.key === "estimatedValue" &&
    typeof value === "number"
  ) {
    return value.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }
 
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
 
  return String(value);
}
 
function getDisplayFields(lead) {
  // First priority: API-provided display fields
  if (
    Array.isArray(lead.displayFields) &&
    lead.displayFields.length > 0
  ) {
    if (lead.category !== "recompetes") return lead.displayFields;
 
    const fields = lead.displayFields.filter((field) => {
      const name = `${field.key || ""} ${field.label || ""}`
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      return !name.includes("incumbent") &&
        !name.includes("expiration") &&
        !name.includes("expires") &&
        !name.includes("expiry") &&
        !name.includes("enddate");
    });
 
    if (fields.length > 0) {
      return fields.map((field) => {
        const name = `${field.key || ""} ${field.label || ""}`
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        return {
          ...field,
          highlighted:
            field.highlighted === true ||
            name.includes("estimatedvalue") ||
            name.includes("estvalue") ||
            name.includes("prevsetaside") ||
            name.includes("previoussetaside"),
        };
      });
    }
  }
 
// Second priority: Notice type configuration
const noticeConfig = getLeadNoticeConfig(lead);
 
// Third priority: Category configuration
const configuredFields =
  noticeConfig?.fields ||
  leadCategoryConfig[lead.category]?.fields;
 
  if (configuredFields?.length) {
    return configuredFields.map((field) => ({
      ...field,
      value: lead[field.key],
    }));
  }
 
  if (lead.category === "recompetes") {
    const leadSource = String(lead.leadSource || "").toLowerCase();
    const awardId =
      lead.awardId || (leadSource.includes("award") ? lead.noticeId : null);
    const contractNumber =
      lead.contractNumber ||
      (leadSource.includes("contract") ? lead.noticeId : null);
    const fields = [
      { key: "estimatedValue", label: "EST. VALUE", highlighted: true },
      { key: "previousSetAside", label: "PREV SET-ASIDE", highlighted: true },
      { key: "naicsCode", label: "NAICS CODE" },
      ...(leadSource.includes("contract")
        ? [{ key: "contractNumber", label: "CONTRACT #" }]
        : leadSource.includes("award")
          ? [{ key: "awardId", label: "AWARD ID (PIID)" }]
          : [
              { key: "awardId", label: "AWARD ID (PIID)" },
              { key: "contractNumber", label: "CONTRACT #" },
            ]),
      { key: "leadSource", label: "LEAD SOURCE" },
    ];
    const values = { ...lead, awardId, contractNumber };
 
    return fields
      .filter(
        (field) =>
          values[field.key] !== null &&
          values[field.key] !== undefined &&
          values[field.key] !== ""
      )
      .map((field) => ({
        ...field,
        value: values[field.key],
      }));
  }
 
  // Third priority: Generic fallback fields
  const fallbackFields = [
    { key: "estimatedValue", label: "EST. VALUE" },
    { key: "setAside", label: "SET-ASIDE" },
    { key: "naicsCode", label: "NAICS CODE" },
    { key: "noticeId", label: "NOTICE ID" },
    { key: "vehicle", label: "VEHICLE" },
    { key: "targetSetAside", label: "TARGET SET-ASIDE" },
    { key: "sin", label: "SIN" },
    { key: "leadSource", label: "LEAD SOURCE" },
  ];
 
  return fallbackFields
    .filter(
      (field) =>
        lead[field.key] !== null &&
        lead[field.key] !== undefined &&
        lead[field.key] !== ""
    )
    .map((field) => ({
      ...field,
      value: lead[field.key],
    }));
}
 
export default function LeadCardDetails({ lead }) {
  const fields = getDisplayFields(lead);
 
  if (fields.length === 0) {
    return null;
  }
 
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-2 border-y border-[#D1D5DB] py-4 sm:grid-cols-2">
      {fields.map((field, index) => (
        <div
          key={`${field.key}-${index}`}
          className={`min-w-0 rounded-lg px-2.5 py-2 ${
            field.highlighted
              ? "min-h-[72px] border border-[#F0F2F5] bg-[#F7F8FA]"
              : ""
          } ${
            field.accent ? "border-[#DCE6F5]" : ""
          }`}
        >
          <p
            className={`text-xs font-semibold leading-5 ${
              field.accent
                ? "text-[#3064E8]"
                : "text-[#6B7280]"
            }`}
          >
            {field.label}
          </p>
 
          <p
            className={`break-words text-sm font-semibold leading-5 ${
              field.accent
                ? "text-[#1E3A8A]"
                : "text-[#9CA3AF]"
            }`}
          >
            {formatValue(field.value, field)}
          </p>
        </div>
      ))}
    </div>
  );
}
 