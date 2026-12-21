function normalizeCategory(value) {
  const category = String(value || "unknown")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
 
  const aliases = {
    "samgov": "sam-gov",
    "sam-gov-solicitations": "sam-gov",
    "sam-gov-leads": "sam-gov",
 
    "procurementnotice": "procurement-notices",
    "procurement-notice": "procurement-notices",
    "procurementnotices": "procurement-notices",
 
    "recompete": "recompetes",
    "re-compete": "recompetes",
    "re-competes": "recompetes",
  };
 
  return aliases[category] || category || "unknown";
}
 
function normalizeStatus(value) {
  const status = String(value || "unknown")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
 
  const aliases = {
    inevaluation: "in-evaluation",
    saveforlater: "save-for-later",
    contendernow: "contender-now",
    planstopursue: "plans-to-pursue",
  };
 
  return aliases[status] || status || "unknown";
}
 
function getFieldName(value, fallback = "Not Available") {
  if (typeof value === "string") {
    return value.trim() || fallback;
  }
 
  return value?.name || value?.key || fallback;
}
 
function getCategoryLabel(category, raw) {
  const labels = {
    "sam-gov": "SAM.gov Solicitations",
    "procurement-notices": "Procurement Notices",
    recompetes: "Re-Competes",
  };
 
  return (
    raw.categoryLabel ||
    labels[category] ||
    getFieldName(
      raw.leadType ?? raw.category,
      "Unknown Category"
    )
  );
}
 
function normalizeDisplayFields(fields) {
  if (!Array.isArray(fields)) return [];
 
  return fields
    .filter(
      (field) =>
        field &&
        typeof field.label === "string" &&
        field.label.trim() &&
        (
          field.value == null ||
          ["string", "number", "boolean"].includes(
            typeof field.value
          )
        )
    )
    .map((field, index) => ({
      key: field.key || `field-${index}`,
      label: field.label,
      value: field.value,
      highlighted: field.highlighted === true,
      accent: field.accent === true,
    }));
}
 
export function mapLead(raw) {
  const id = raw.id ?? raw.leadId;
 
  if (id == null || String(id).trim() === "") {
    throw new Error("Lead record is missing a unique ID.");
  }
 
  const category = normalizeCategory(
    raw.leadType?.key ??
    raw.leadType?.name ??
    raw.category
  );
 
  const status = normalizeStatus(
    raw.leadWorkspaceStatus?.key ??
    raw.leadWorkspaceStatus?.name ??
    (typeof raw.status === "string" ? raw.status : null)
  );
 
  const isWorkspaceItem =
    typeof raw.isWorkspaceItem === "boolean"
      ? raw.isWorkspaceItem
      : raw.isSaved === true;
 
  return {
    id: String(id),
 
    externalReferenceCode:
      raw.externalReferenceCode ?? null,
 
    category,
 
    categoryLabel: getCategoryLabel(category, raw),
 
    status,
 
    noticeType: getFieldName(
      raw.requestType ?? raw.noticeType
    ),
 
    title: raw.title || "Untitled Lead",
 
    description: raw.description || "",
 
    agency: getFieldName(
      raw.agency || raw.agencyName || raw.awardingAgencyName
    ),
 
    incumbent: getFieldName(
      raw.incumbent || raw.incumbentName || raw.currentIncumbent
    ),
 
    location: getFieldName(raw.location),
 
    estimatedValue: raw.estimatedValue ?? null,
 
    setAside: raw.setAside ?? null,
 
    previousSetAside:
      raw.previousSetAside ??
      raw.prevSetAside ??
      raw.setAside ??
      null,
 
    naicsCode:
      raw.nAICSCode ?? raw.naicsCode ?? null,
 
    noticeId:
      raw.noticeID ?? raw.noticeId ?? null,
 
    awardId: raw.awardId || raw.awardID || raw.awardNumber || null,
 
    contractNumber:
      raw.contractNumber ||
      raw.contractNo ||
      raw.contractId ||
      raw.contractID ||
      null,
 
    psc: raw.psc ?? null,
 
    capability: raw.capability ?? null,
 
    vehicle: raw.vehicle ?? null,
 
    targetSetAside:
  raw.targetSetAside?.trim() ||
  (
    String(raw.requestType?.key || "")
      .toLowerCase() === "forecast"
      ? raw.setAside
      : null
  ) ||
  null,
 
    sin: raw.sIN ?? raw.sin ?? null,
 
    leadSource: raw.leadSource ?? null,
 
    sourceRecordId:
      raw.sourceRecordID ?? raw.sourceRecordId ?? null,
      postedDate: raw.postedDate ?? null,
    responseDueDate: raw.responseDueDate ?? null,
 
    expirationDate:
      raw.expirationDate ??
      raw.expiryDate ??
      raw.expiresOn ??
      raw.expiresAt ??
      raw.expires ??
      raw.expiration ??
      raw.contractExpirationDate ??
      raw.contractEndDate ??
      raw.endDate ??
      raw.potentialEndDate ??
      null,
 
    estimatedActionDate:
      raw.estimatedActionDate ?? null,
 
    releaseQuarter: raw.releaseQuarter ?? null,
 
    isWorkspaceItem,
 
    isSaved: isWorkspaceItem,
 
    dateCreated: raw.dateCreated ?? null,
 
    dateModified: raw.dateModified ?? null,
 
    displayFields: normalizeDisplayFields(
      raw.displayFields
    ),
  };
}
 
export function mapLeadResponse(response) {
  const records = Array.isArray(response)
    ? response
    : response?.data ?? response?.items;
 
  if (!Array.isArray(records)) {
    throw new Error("Invalid lead response format.");
  }
 
  return {
    data: records.map(mapLead),
 
    totalElements:
      response?.totalElements ??
      response?.totalCount ??
      records.length,
 
    page: response?.page ?? 1,
 
    pageSize: response?.pageSize ?? records.length,
 
    lastPage: response?.lastPage ?? 1,
  };
}
 