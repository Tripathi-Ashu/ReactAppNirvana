import { leadTypeOptions } from "./advancedLeadFilter";

export const refineSearchCategories = [
  { key: "agency", label: "Agency" },
  { key: "naicsCode", label: "NAICS" },
  { key: "psc", label: "PSC" },
  { key: "location", label: "Location" },
  { key: "setAside", label: "Set-Aside" },
  { key: "category", label: "Lead Type" },
  { key: "noticeType", label: "Sub Lead Type" },
  { key: "leadSource", label: "Source of Data" },
];

function normalize(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  const aliases = {
    "no set aside": "no set aside used",
  };

  return aliases[normalized] || normalized;
}

function isValidValue(value) {
  const normalized = normalize(value);

  return (
    normalized !== "" &&
    normalized !== "--" &&
    normalized !== "not available"
  );
}

function getFieldValues(lead, key) {
  const rawValue =
    key === "setAside"
      ? lead.setAside || lead.targetSetAside
      : lead[key];

  const values = Array.isArray(rawValue)
    ? rawValue
    : [rawValue];

  return values
    .map((value) =>
      typeof value === "object" && value !== null
        ? value.name || value.key || ""
        : value
    )
    .filter(isValidValue)
    .map((value) => String(value).trim());
}

function getOptionLabel(key, value) {
  if (key === "category") {
    return (
      leadTypeOptions.find(
        (option) =>
          normalize(option.value) === normalize(value)
      )?.label || value
    );
  }

  return value;
}

// Generate dynamic filter options and counts
export function getRefineSearchOptions(leads = []) {
  const result = {};

  refineSearchCategories.forEach(({ key }) => {
    const options = new Map();

    leads.forEach((lead) => {
      const values = getFieldValues(lead, key);
      const countedValues = new Set();

      values.forEach((value) => {
        const normalizedValue = normalize(value);

        if (countedValues.has(normalizedValue)) {
          return;
        }

        countedValues.add(normalizedValue);

        if (options.has(normalizedValue)) {
          options.get(normalizedValue).count += 1;
        } else {
          options.set(normalizedValue, {
            value: normalizedValue,
            label: getOptionLabel(key, value),
            count: 1,
          });
        }
      });
    });

    result[key] = Array.from(options.values()).sort(
      (a, b) =>
        b.count - a.count ||
        a.label.localeCompare(b.label)
    );
  });

  return result;
}

// Default state: all available options selected
export function createDefaultRefineFilters() {
  return Object.fromEntries(
    refineSearchCategories.map(({ key }) => [
      key,
      null,
    ])
  );
}

// Apply refine search filters
export function applyRefineSearchFilters(
  leads = [],
  filters = {}
) {
  return leads.filter((lead) =>
    refineSearchCategories.every(({ key }) => {
      const selectedValues = filters[key];

      // Null means no restriction on this field
      if (
        selectedValues == null ||
        !Array.isArray(selectedValues)
      ) {
        return true;
      }

      // All options unchecked
      if (selectedValues.length === 0) {
        return false;
      }

      const fieldValues = getFieldValues(
        lead,
        key
      ).map(normalize);

      return selectedValues.some((value) =>
        fieldValues.includes(normalize(value))
      );
    })
  );
}