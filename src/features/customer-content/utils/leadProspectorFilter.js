
import {
  leadFilterOptions,
} from "../config/leadProspectorConfig";

export const initialLeadFilters = {
  search: "",
  agency: "",
  setAside: "",
  category: "",
};

// Common text normalization
function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Agency value mapping
const agencyAliases = {
  "dept of defense": "department of defense",
  "department of defense": "department of defense",

  "general services administration":
    "general services administration",

  "justice, department of": "department of justice",
  "department of justice": "department of justice",

  "department of the interior":
    "department of the interior",

  "department of homeland security":
    "department of homeland security",
};

// Set-aside value mapping
const setAsideAliases = {
  "no set aside": "no set aside used",
  "no set aside used": "no set aside used",

  "small business set aside - total":
    "total small business set aside",

  "total small business set-aside":
    "total small business set aside",

  "total small business set aside":
    "total small business set aside",

  "small business set-aside - total":
    "total small business set aside",
};

function normalizeAgency(value) {
  const normalized = normalize(value);

  return agencyAliases[normalized] ?? normalized;
}

function normalizeSetAside(value) {
  const normalized = normalize(value);

  return setAsideAliases[normalized] ?? normalized;
}

// Handle different lead categories
function getSetAside(lead) {
  return lead.setAside || lead.targetSetAside || "";
}

// Generate filter options
export function getLeadFilterOptions(leads = []) {
  const categories = new Map();

  leads.forEach((lead) => {
    if (lead.category) {
      categories.set(
        lead.category,
        lead.categoryLabel || lead.category
      );
    }
  });

  return {
    // Static options from configuration
    agencies: leadFilterOptions.agencies,

    setAsides: leadFilterOptions.setAsides,

    // Dynamic categories from lead data
    categories: Array.from(
      categories,
      ([value, label]) => ({ value, label })
    ).sort((a, b) =>
      a.label.localeCompare(b.label)
    ),
  };
}

// Apply search and filters
export function filterLeads(leads = [], filters = {}) {
  const search = normalize(filters.search);

  const selectedAgency =
    normalizeAgency(filters.agency);

  const selectedSetAside =
    normalizeSetAside(filters.setAside);

  return leads.filter((lead) => {
    const searchableFields = [
      lead.title,
      lead.description,
      lead.agency,
      lead.location,
      lead.noticeId,
      lead.noticeType,
      lead.naicsCode,
      lead.categoryLabel,
      lead.vehicle,
      lead.leadSource,
      lead.setAside,
      lead.targetSetAside,

      ...(lead.displayFields || []).map(
        (field) => field.value
      ),
    ];

    const matchesSearch =
      !search ||
      searchableFields.some((value) =>
        normalize(value).includes(search)
      );

    const matchesAgency =
      !selectedAgency ||
      normalizeAgency(lead.agency) === selectedAgency;

    const matchesSetAside =
      !selectedSetAside ||
      normalizeSetAside(getSetAside(lead)) ===
        selectedSetAside;

    const matchesCategory =
      !filters.category ||
      lead.category === filters.category;

    return (
      matchesSearch &&
      matchesAgency &&
      matchesSetAside &&
      matchesCategory
    );
  });
}
