import { Link, useLocation } from "react-router";
import { getLeadNoticeConfig } from "../../config/leadProspectorConfig";
import { getLeadCardDate } from "../../utils/leadProspectorDates";
 
function normalizeFieldName(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}
 
function getDisplayFieldValue(lead, acceptedNames) {
  if (!Array.isArray(lead.displayFields)) return undefined;
 
  const accepted = new Set(acceptedNames.map(normalizeFieldName));
  const field = lead.displayFields.find(
    ({ key, label }) =>
      accepted.has(normalizeFieldName(key)) ||
      accepted.has(normalizeFieldName(label))
  );
 
  return field?.value;
}
 
function getIdentifier(value) {
  if (value === null || value === undefined) return "";
 
  const identifier = String(value).trim();
  return ["", "--", "n/a", "not available", "unknown"].includes(
    identifier.toLowerCase()
  )
    ? ""
    : identifier;
}
 
function getRecompeteTarget(lead, search) {
  const leadSource = normalizeFieldName(lead.leadSource);
  const awardId =
    getIdentifier(lead.awardId) ||
    getIdentifier(
      getDisplayFieldValue(lead, [
        "awardId",
        "awardNumber",
        "award",
        "awardIdPiid",
      ])
    ) ||
    (leadSource.includes("award") ? getIdentifier(lead.noticeId) : "");
  if (awardId) {
    return `/data/awards/${encodeURIComponent(awardId)}${search}`;
  }
 
  const contractNumber =
    getIdentifier(lead.contractNumber) ||
    getIdentifier(
      getDisplayFieldValue(lead, [
        "contractNumber",
        "contractNo",
        "contractId",
        "contract",
        "piid",
      ])
    ) ||
    (leadSource.includes("contract") ? getIdentifier(lead.noticeId) : "");
  if (contractNumber) {
    return `/data/contracts/${encodeURIComponent(contractNumber)}${search}`;
  }
 
  const agencyName =
    getIdentifier(lead.agency) ||
    getIdentifier(
      getDisplayFieldValue(lead, [
        "agency",
        "agencyName",
        "awardingAgency",
        "awardingAgencyName",
      ])
    );
  if (!agencyName) return "";
 
  const searchParams = new URLSearchParams(search);
  searchParams.set("agencyName", agencyName);
  return `/data/agencies?${searchParams.toString()}`;
}
 
function formatDate(value) {
  if (!value) return "Not Available";
 
  const date = new Date(value);
 
  if (Number.isNaN(date.getTime())) {
    return "Not Available";
  }
 
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
 
export default function LeadCardActions({ lead }) {
  const location = useLocation();
  const noticeConfig = getLeadNoticeConfig(lead);
 
  const dateLabel =
    noticeConfig?.dateLabel ||
    (lead.category === "recompetes" ? "Expires" : "Responses Due");
 
  const dateValue = getLeadCardDate(lead);
 
  const canViewDetails = lead.category === "sam-gov";
  const solicitationNumber =
    typeof lead.noticeId === "string"
      ? lead.noticeId.trim()
      : typeof lead.noticeId === "number" && Number.isFinite(lead.noticeId)
        ? String(lead.noticeId)
        : "";
  const canOpenSolicitation = canViewDetails && solicitationNumber !== "";
  const recompeteTarget =
    lead.category === "recompetes"
      ? getRecompeteTarget(lead, location.search)
      : "";
 
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
 
      {/* Response Due Date */}
      <div className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#374151] shadow-md">
        <ClockIcon />
        {dateLabel}: {formatDate(dateValue)}
      </div>
 
      {/* Details Button */}
      {recompeteTarget ? (
        <Link
          to={recompeteTarget}
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#E65000] hover:underline"
        >
          Details
          <ArrowIcon />
        </Link>
      ) : canOpenSolicitation ? (
        <Link
          to={`/data/solicitations/${encodeURIComponent(solicitationNumber)}`}
          className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#3064E8] hover:underline"
        >
          Details
          <ArrowIcon />
        </Link>
      ) : (
        <button
          type="button"
          disabled
          title={
            canViewDetails
              ? "Solicitation number unavailable"
              : lead.category === "recompetes"
                ? "No matching award, contract, or agency found"
                : "Details integration pending"
          }
          className="inline-flex cursor-not-allowed items-center gap-2 text-[13px] font-semibold text-gray-400"
        >
          Details
          <ArrowIcon />
        </button>
      )}
 
    </div>
  );
}
 
function ClockIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
 
function ArrowIcon() {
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
      <path d="M7 17 17 7M7 7h10v10" />
    </svg>
  );
}
 