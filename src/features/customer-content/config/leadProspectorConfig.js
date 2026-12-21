export const leadCategoryConfig = {
  "sam-gov": {
    label: "SAM.gov Solicitations",
    badgeClass: "border-[#C5E2EF] bg-[#EFF8FC] text-[#1559AD]",
    dotClass: "bg-[#3498DB]",

    fields: [
      {
        key: "estimatedValue",
        label: "EST. VALUE",
        fallback: "TBD (Research)",
        highlighted: true,
      },
      {
        key: "setAside",
        label: "SET-ASIDE",
        fallback: "--",
        highlighted: true,
        accent: true,
      },
      {
        key: "naicsCode",
        label: "NAICS CODE",
      },
      {
        key: "noticeId",
        label: "NOTICE ID",
      },
    ],
  },

  "procurement-notices": {
    label: "Procurement Notices",
    badgeClass: "border-[#DDD6FE] bg-[#F5F3FF] text-[#5B21B6]",
    dotClass: "bg-[#8B5CF6]",

    fields: [
      {
        key: "vehicle",
        label: "VEHICLE",
        highlighted: true,
      },
      {
        key: "targetSetAside",
        label: "TARGET SET-ASIDE",
        highlighted: true,
      },
      {
        key: "sin",
        label: "SIN",
      },
      {
        key: "noticeId",
        label: "NOTICE ID",
      },
      {
        key: "leadSource",
        label: "LEAD SOURCE",
      },
    ],
  },
};

export const leadWorkspaceGroups = [
  {
    key: "in-evaluation",
    label: "In Evaluation",
    headerClass: "bg-[#C3D9F8]",
  },
  {
    key: "save-for-later",
    label: "Save for Later",
    headerClass: "bg-[#F6CCCC]",
  },
  {
    key: "contender-now",
    label: "Contender Now",
    headerClass: "bg-[#FFF099]",
  },
  {
    key: "plans-to-pursue",
    label: "Plans to Pursue",
    headerClass: "bg-[#C4F4D3]",
  },
];
export const leadFilterOptions = {
  agencies: [
    "DEPT OF DEFENSE",
    "General Services Administration",
    "JUSTICE, DEPARTMENT OF",
    "Department Of The Interior",
    "Department Of Homeland Security",
  ],

  setAsides: [
    "No Set Aside Used",
    "Small Business Set Aside - Total",
  ],
};

export const leadNoticeTypeConfig = {
  "sam-gov": {
    forecast: {
      fields: [
        {
          key: "estimatedValue",
          label: "EST. VALUE",
          fallback: "TBD (Research)",
          highlighted: true,
        },
        {
          key: "targetSetAside",
          label: "TARGET SET-ASIDE",
          highlighted: true,
        },
        {
          key: "naicsCode",
          label: "NAICS CODE",
        },
        {
          key: "releaseQuarter",
          label: "RELEASE QTR",
        },
      ],

      dateKey: "estimatedActionDate",
      dateLabel: "Est Action",
    },

    rfi: {
      fields: [
        {
          key: "estimatedValue",
          label: "EST. VALUE",
          fallback: "TBD (Research)",
          highlighted: true,
        },
        {
          key: "targetSetAside",
          label: "TARGET SET-ASIDE",
          highlighted: true,
        },
        {
          key: "naicsCode",
          label: "NAICS CODE",
        },
        {
          key: "noticeId",
          label: "NOTICE ID",
        },
      ],

      dateKey: "responseDueDate",
      dateLabel: "Responses Due",
    },
  },
};

export function getLeadNoticeConfig(lead) {
  const noticeType = String(lead.noticeType || "")
    .trim()
    .toLowerCase();

  const categoryConfig =
    leadNoticeTypeConfig[lead.category];

  if (!categoryConfig) {
    return null;
  }

  if (noticeType.includes("forecast")) {
    return categoryConfig.forecast || null;
  }

  if (
    noticeType === "rfi" ||
    noticeType.includes("request for information")
  ) {
    return categoryConfig.rfi || null;
  }

  return null;
}