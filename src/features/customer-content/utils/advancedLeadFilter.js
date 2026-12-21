import {
  leadFilterOptions,
} from "../config/leadProspectorConfig";
export const leadTypeOptions = [
  { label: "Recompete", value: "recompetes" },
  { label: "Sam.Gov", value: "sam-gov" },
  { label: "Procurement", value: "procurement-notices" },
];

export const advancedFilterCategories = [
  { label: "Lead Type", value: "category" },
  { label: "Agency", value: "agency" },
  { label: "NAICS", value: "naicsCode" },
  { label: "PSC", value: "psc" },
  { label: "Capability", value: "capability" },
  { label: "Set Aside", value: "setAside" },
  { label: "Source of Data", value: "leadSource" },
  { label: "Location", value: "location" },
];
export const categoryPageFilterCategories =
  advancedFilterCategories.filter(
    (category) => category.value !== "category"
  );
export function createDefaultAdvancedFilters(
  defaultCategory = "category"
) {
  return {
    search: "",
    clauses: [
      {
        id: "default-clause",
        enabled: true,
        category: defaultCategory,
        values:
          defaultCategory === "category"
            ? leadTypeOptions.map(
                (option) => option.value
              )
            : [],
      },
    ],
  };
}

function normalize(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();

  const aliases = {
    "no set aside": "no set aside used",
  };

  return aliases[normalized] || normalized;
}

function getFieldValue(lead, category) {
  if (category === "setAside") {
    return lead.setAside || lead.targetSetAside || "";
  }

  return lead[category];
}

export function getAdvancedFilterOptions(
  category,
  leads = []
) {
  if (category === "category") {
    return leadTypeOptions;
  }

  const configuredOptions = {
    agency: leadFilterOptions.agencies,
    setAside: leadFilterOptions.setAsides,
  };

  const recordValues = leads.flatMap((lead) => {
    const value = getFieldValue(lead, category);

    return Array.isArray(value) ? value : [value];
  });

  const values = [
    ...new Set(
      [
        ...(configuredOptions[category] || []),
        ...recordValues,
      ]
        .filter(
          (value) =>
            value != null &&
            String(value).trim() !== "" &&
            value !== "--" &&
            value !== "Not Available"
        )
        .map((value) => String(value).trim())
    ),
  ];

  return values.map((value) => ({
    label: value,
    value,
  }));
}

export function applyAdvancedLeadFilters(
  leads = [],
  filters = createDefaultAdvancedFilters()
) {
  const search = normalize(filters.search);

  const activeClauses = filters.clauses.filter(
    (clause) =>
      clause.enabled && clause.values.length > 0
  );

  return leads.filter((lead) => {
    const searchableFields = [
      lead.title,
      lead.description,
      lead.agency,
      lead.location,
      lead.noticeId,
      lead.noticeType,
      lead.naicsCode,
      lead.psc,
      lead.capability,
      lead.categoryLabel,
      lead.vehicle,
      lead.leadSource,
      lead.setAside,
      lead.targetSetAside,
      ...(lead.displayFields || []).map(
        (field) => field.value
      ),
    ].flat();

    const matchesSearch =
      !search ||
      searchableFields.some((value) =>
        normalize(value).includes(search)
      );

    const matchesClauses = activeClauses.every(
      (clause) => {
        const rawValue = getFieldValue(
          lead,
          clause.category
        );

        const fieldValues = Array.isArray(rawValue)
          ? rawValue
          : [rawValue];

        return clause.values.some((selectedValue) =>
          fieldValues.some(
            (fieldValue) =>
              normalize(fieldValue) ===
              normalize(selectedValue)
          )
        );
      }
    );

    return matchesSearch && matchesClauses;
  });
}