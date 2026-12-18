import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { fetchAwardDetail } from "../api/marketIntelApi";

const OVERVIEW_SECTIONS = [
  { id: "key-details", label: "Key Details" },
  { id: "agency-information", label: "Agency Information" },
  { id: "classifications", label: "Classifications" },
  { id: "description", label: "Description" },
  { id: "vendor-information", label: "Vendor Information" },
  { id: "sub-award-information", label: "Sub Award Information" },
];

const SECONDARY_TABS = [
  { id: "transaction-history", label: "Transaction History" },
  { id: "award-amount", label: "Award Amount" },
  { id: "federal-accounts", label: "Federal Accounts" },
];

const SUB_AWARD_MATCH_OPTIONS = [
  { value: "starting", label: "Starting" },
  { value: "ending", label: "Ending" },
  { value: "contains", label: "Contains" },
  { value: "exact", label: "Exact match" },
];

const SUB_AWARD_PAGE_SIZE = 20;

function matchesSubAwardName(name, keyword, matchType) {
  const text = String(name ?? "").trim().toLowerCase();
  const kw = String(keyword ?? "").trim().toLowerCase();
  if (!kw) return true;
  if (matchType === "starting") return text.startsWith(kw);
  if (matchType === "ending") return text.endsWith(kw);
  if (matchType === "exact") return text === kw;
  return text.includes(kw);
}

function formatCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "--";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatCompactCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "--";
  }

  const num = Number(value);
  if (num === 0) return "$0";

  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 1_000_000_000) {
    return `${sign}$${(abs / 1_000_000_000).toFixed(2).replace(/\.00$/, "")}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(2).replace(/\.00$/, "")}M`;
  }
  if (abs >= 1_000) {
    return `${sign}$${(abs / 1_000).toFixed(2).replace(/\.00$/, "")}K`;
  }

  return formatCurrency(num);
}

function formatDate(dateStr) {
  if (!dateStr) return "--";
  const parsed = new Date(
    dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`
  );
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatPercentage(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "0%";
  }
  const num = Number(value);
  return `${Number.isInteger(num) ? num : Number(num.toFixed(2))}%`;
}

function getInitials(name) {
  if (!name) return "VN";
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const items = [];
  const start = Math.max(0, Math.min(currentPage - 2, totalPages - 5));
  const end = Math.min(totalPages - 1, start + 4);
  for (let i = start; i <= end; i++) items.push(i);
  if (end < totalPages - 2) items.push("ellipsis");
  if (end < totalPages - 1) items.push(totalPages - 1);
  return items;
}

function toFiniteNumber(val) {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

function joinAddressParts(parts) {
  return parts
    .map((p) => (p != null ? String(p).trim() : ""))
    .filter(Boolean)
    .join(", ");
}

export default function AwardDetailPage() {
  const { awardId: routeAwardId, id: routeId } = useParams();
  const awardId = routeAwardId || routeId;
  const navigate = useNavigate();
  const location = useLocation();

  const [award, setAward] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [activeSection, setActiveSection] = useState("key-details");

  // Subsidiaries / Vendor Modal state
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [vendorModalTab, setVendorModalTab] = useState("associated-entities");
  const [entitySearchInput, setEntitySearchInput] = useState("");
  const [appliedEntityKeyword, setAppliedEntityKeyword] = useState("");

  // Sub Award table search, pagination & sorting state
  const [subAwardMatchType, setSubAwardMatchType] = useState("contains");
  const [subAwardDropdownOpen, setSubAwardDropdownOpen] = useState(false);
  const [subAwardSearchInput, setSubAwardSearchInput] = useState("");
  const [appliedSubAwardKeyword, setAppliedSubAwardKeyword] = useState("");
  const [appliedSubAwardMatchType, setAppliedSubAwardMatchType] =
    useState("contains");
  const [subAwardPage, setSubAwardPage] = useState(0);
  const [subAwardSort, setSubAwardSort] = useState({
    key: "name",
    direction: "asc",
  });
  const subAwardDropdownRef = useRef(null);

  // Federal Accounts table pagination & sorting state
  const [fedAccountPage, setFedAccountPage] = useState(0);
  const [fedAccountPageSize, setFedAccountPageSize] = useState(20);
  const [fedAccountSort, setFedAccountSort] = useState({
    key: "obligatedAmount",
    direction: "asc",
  });

  useEffect(() => {
    if (!awardId) {
      setError("Award ID is required");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setSubAwardPage(0);
    setSubAwardMatchType("contains");
    setSubAwardDropdownOpen(false);
    setSubAwardSearchInput("");
    setAppliedSubAwardKeyword("");
    setAppliedSubAwardMatchType("contains");
    setFedAccountPage(0);

    fetchAwardDetail(awardId, controller.signal)
      .then((data) => {
        setAward(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load award details.");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [awardId]);

  useEffect(() => {
    if (!subAwardDropdownOpen) return;
    function handleOutsideClick(e) {
      if (
        subAwardDropdownRef.current &&
        !subAwardDropdownRef.current.contains(e.target)
      ) {
        setSubAwardDropdownOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") setSubAwardDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [subAwardDropdownOpen]);

  useEffect(() => {
    if (!award || activeTab !== "overview") return;

    const handleScroll = () => {
      for (let i = OVERVIEW_SECTIONS.length - 1; i >= 0; i--) {
        const section = document.getElementById(OVERVIEW_SECTIONS[i].id);
        if (section && section.getBoundingClientRect().top <= 180) {
          setActiveSection(OVERVIEW_SECTIONS[i].id);
          break;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [award, activeTab]);

  // Close Vendor / Subsidiaries modal on Escape key
  useEffect(() => {
    if (!isVendorModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsVendorModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isVendorModalOpen]);

  // Normalize Vendor Summary & Associated Entities from /api/spend-insights/awards/{awardId}
  const vendorSummary = useMemo(() => {
    if (!award) return null;

    const vendorName =
      award.recipientName || award.parentRecipientName || "--";

    const uei =
      award.uei || award.recipientUei || award.vendorUei || "--";

    const cageCode =
      award.cageCode ||
      award.recipientCageCode ||
      award.vendorCageCode ||
      "--";

    const duns =
      award.duns || award.recipientDuns || award.vendorDuns || "--";

    const locationText =
      award.vendorLocation ||
      award.recipientLocation ||
      award.recipientFullAddress ||
      joinAddressParts([
        award.recipientAddressLine1 || award.recipientAddress,
        award.recipientCity,
        award.recipientState,
        award.recipientCountry,
        award.recipientZip,
      ]) ||
      award.awardingOfficeName ||
      "--";

    const rawBusinessTypes =
      award.businessTypes ??
      award.businessType ??
      award.recipientBusinessTypes ??
      award.recipientBusinessType;

    const businessTypesText = Array.isArray(rawBusinessTypes)
      ? rawBusinessTypes.filter(Boolean).join(", ") || "--"
      : rawBusinessTypes
        ? String(rawBusinessTypes)
        : "--";

    const rawLastYearObligation =
      award.lastYearObligation ??
      award.lastFullFyObligations ??
      award.lastFullFyObligation ??
      award.previousYearObligation ??
      award.vendorLastYearObligation;

    const lastYearObligation =
      rawLastYearObligation !== null &&
      rawLastYearObligation !== undefined &&
      rawLastYearObligation !== ""
        ? String(rawLastYearObligation)
        : "--";

    const rawTotalTransactions =
      award.totalTransactions ??
      award.vendorTotalTransactions ??
      award.transactionCount;

    const totalTransactions =
      rawTotalTransactions !== null &&
      rawTotalTransactions !== undefined &&
      rawTotalTransactions !== ""
        ? String(rawTotalTransactions)
        : "--";

    const rawAssociated =
      award.associatedEntities ||
      award.subsidiaries ||
      award.childRecipients ||
      award.relatedEntities ||
      [];

    const associatedEntities = Array.isArray(rawAssociated)
      ? rawAssociated.map((ent, idx) => ({
          id: ent.id ?? idx,
          vendorName:
            ent.vendorName || ent.recipientName || ent.name || "--",
          uei: ent.uei || ent.recipientUei || "--",
          cageCode: ent.cageCode || ent.recipientCageCode || "--",
          duns: ent.duns || ent.recipientDuns || "--",
          lastFullFyObligations:
            ent.lastFullFyObligations ??
            ent.lastYearObligation ??
            ent.obligations ??
            "--",
          totalTransactions:
            ent.totalTransactions ?? ent.transactionCount ?? "--",
          location:
            ent.location ||
            joinAddressParts([
              ent.addressLine1 || ent.address,
              ent.city,
              ent.state,
              ent.country,
              ent.zip,
            ]) ||
            "--",
        }))
      : [];

    return {
      vendorName,
      uei,
      cageCode,
      duns,
      location: locationText,
      businessTypes: businessTypesText,
      lastYearObligation,
      totalTransactions,
      associatedEntities,
    };
  }, [award]);

  const filteredAssociatedEntities = useMemo(() => {
    if (!vendorSummary) return [];
    const kw = appliedEntityKeyword.trim().toLowerCase();
    if (!kw) return vendorSummary.associatedEntities;

    return vendorSummary.associatedEntities.filter((ent) =>
      [
        ent.vendorName,
        ent.uei,
        ent.cageCode,
        ent.duns,
        ent.lastFullFyObligations,
        ent.totalTransactions,
        ent.location,
      ].some((field) => String(field ?? "").toLowerCase().includes(kw))
    );
  }, [vendorSummary, appliedEntityKeyword]);

  // Normalize Award Amount metrics directly from API fields (null -> "--")
  const awardAmountMetrics = useMemo(() => {
    if (!award) return null;

    const potentialTotalValueAwar = toFiniteNumber(
      award.potentialTotalValueAwar
    );
    const currentAwardValue = toFiniteNumber(award.currentAwardValue);
    const totalObligation = toFiniteNumber(award.totalObligation);
    const outlayedAmount = toFiniteNumber(award.outlayedAmount);
    const remainingAmount = toFiniteNumber(award.remainingAmount);

    const baseDenominator =
      potentialTotalValueAwar && potentialTotalValueAwar > 0
        ? potentialTotalValueAwar
        : currentAwardValue && currentAwardValue > 0
          ? currentAwardValue
          : totalObligation && totalObligation > 0
            ? totalObligation
            : 0;

    const primaryNumerator = totalObligation ?? currentAwardValue ?? 0;
    const filledPercent =
      baseDenominator > 0
        ? Math.min(100, Math.max(0, (primaryNumerator / baseDenominator) * 100))
        : 0;

    return {
      potentialTotalValueAwar,
      currentAwardValue,
      totalObligation,
      outlayedAmount,
      remainingAmount,
      filledPercent,
    };
  }, [award]);

  // Normalize Sub Awards from /api/spend-insights/awards/{awardId}
  const normalizedSubAwards = useMemo(() => {
    const rawList =
      award?.subawards ||
      award?.subAwards ||
      award?.subAwardList ||
      award?.sub_awards ||
      [];
    if (!Array.isArray(rawList)) return [];

    return rawList.map((sub, idx) => ({
      id: sub.id ?? idx,
      name:
        sub.name ||
        sub.recipientName ||
        sub.subawardeeName ||
        sub.vendorName ||
        "--",
      uei: sub.uei || sub.recipientUei || sub.subawardeeUei || "--",
      amount:
        sub.amount ??
        sub.subawardAmount ??
        sub.obligatedAmount ??
        sub.totalObligation ??
        null,
      actionDate: sub.actionDate || sub.dateSigned || sub.subawardDate || "",
      description: sub.description || sub.subawardDescription || "--",
    }));
  }, [award]);

  const sortedSubAwards = useMemo(() => {
    const kw = appliedSubAwardKeyword.trim();
    const list = kw
      ? normalizedSubAwards.filter((sub) =>
          matchesSubAwardName(sub.name, kw, appliedSubAwardMatchType)
        )
      : [...normalizedSubAwards];

    const { key, direction } = subAwardSort;
    if (!key) return list;

    list.sort((a, b) => {
      const valA = a[key];
      const valB = b[key];
      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      const numA = Number(valA);
      const numB = Number(valB);
      const cmp =
        key === "amount" && !Number.isNaN(numA) && !Number.isNaN(numB)
          ? numA - numB
          : String(valA).localeCompare(String(valB), undefined, {
              numeric: true,
              sensitivity: "base",
            });

      return direction === "asc" ? cmp : -cmp;
    });

    return list;
  }, [
    normalizedSubAwards,
    appliedSubAwardKeyword,
    appliedSubAwardMatchType,
    subAwardSort,
  ]);

  const isSubAwardFiltered = appliedSubAwardKeyword.trim().length > 0;

  const totalSubAwardsCount = isSubAwardFiltered
    ? sortedSubAwards.length
    : sortedSubAwards.length > 0
      ? sortedSubAwards.length
      : Number(award?.subawardCount ?? 0);

  const subAwardTotalPages = Math.ceil(
    sortedSubAwards.length / SUB_AWARD_PAGE_SIZE
  );

  const paginatedSubAwards = useMemo(() => {
    const start = subAwardPage * SUB_AWARD_PAGE_SIZE;
    return sortedSubAwards.slice(start, start + SUB_AWARD_PAGE_SIZE);
  }, [sortedSubAwards, subAwardPage]);

  const subAwardPageNumbers = useMemo(
    () => buildPageNumbers(subAwardPage, subAwardTotalPages),
    [subAwardPage, subAwardTotalPages]
  );

  // Normalize Federal Accounts from /api/spend-insights/awards/{awardId}
  const normalizedFederalAccounts = useMemo(() => {
    const rawList =
      award?.federalAccounts ||
      award?.federal_accounts ||
      award?.accounts ||
      [];
    if (!Array.isArray(rawList)) return [];

    const totalAwardObligation = Number(award?.totalObligation ?? 0);

    return rawList.map((acc, idx) => {
      const obligated =
        acc.obligatedAmount ??
        acc.amount ??
        acc.totalObligation ??
        acc.obligation ??
        0;

      const rawPct =
        acc.percentageOfTotal ??
        acc.percentage ??
        acc.percentOfTotal ??
        (totalAwardObligation > 0
          ? (Number(obligated) / totalAwardObligation) * 100
          : 0);

      return {
        id: acc.id ?? idx,
        federalAccount:
          acc.federalAccount ||
          acc.federalAccountName ||
          acc.accountTitle ||
          acc.name ||
          acc.title ||
          "--",
        obligatedAmount: obligated,
        percentageOfTotal: rawPct,
        fundingAgency:
          acc.fundingAgency ||
          acc.fundingAgencyName ||
          acc.agencyName ||
          award?.fundingAgencyName ||
          "--",
      };
    });
  }, [award]);

  const sortedFederalAccounts = useMemo(() => {
    const list = [...normalizedFederalAccounts];
    const { key, direction } = fedAccountSort;
    if (!key) return list;

    const parseNumeric = (val) => {
      if (typeof val === "number") return val;
      const cleaned = String(val).replace(/[$,%\s,]/g, "");
      const num = Number(cleaned);
      return cleaned !== "" && !Number.isNaN(num) ? num : NaN;
    };

    list.sort((a, b) => {
      const valA = a[key];
      const valB = b[key];
      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      const isNumericCol =
        key === "obligatedAmount" || key === "percentageOfTotal";
      const numA = isNumericCol ? parseNumeric(valA) : NaN;
      const numB = isNumericCol ? parseNumeric(valB) : NaN;

      const cmp =
        isNumericCol && !Number.isNaN(numA) && !Number.isNaN(numB)
          ? numA - numB
          : String(valA).localeCompare(String(valB), undefined, {
              numeric: true,
              sensitivity: "base",
            });

      return direction === "asc" ? cmp : -cmp;
    });

    return list;
  }, [normalizedFederalAccounts, fedAccountSort]);

  const fedAccountTotalPages = Math.ceil(
    sortedFederalAccounts.length / fedAccountPageSize
  );

  const paginatedFederalAccounts = useMemo(() => {
    const start = fedAccountPage * fedAccountPageSize;
    return sortedFederalAccounts.slice(start, start + fedAccountPageSize);
  }, [sortedFederalAccounts, fedAccountPage, fedAccountPageSize]);

  const fedAccountPageNumbers = useMemo(
    () => buildPageNumbers(fedAccountPage, fedAccountTotalPages),
    [fedAccountPage, fedAccountTotalPages]
  );

  const goToAwardsList = () => {
    navigate({ pathname: "..", search: location.search }, { relative: "path" });
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      goToAwardsList();
    }
  };

  const handleOverviewSelect = (sectionId = "key-details") => {
    setActiveTab("overview");
    setActiveSection(sectionId);
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenSubsidiariesModal = () => {
    setVendorModalTab("associated-entities");
    setEntitySearchInput("");
    setAppliedEntityKeyword("");
    setIsVendorModalOpen(true);
  };

  const handleApplyEntitySearch = (e) => {
    e.preventDefault();
    setAppliedEntityKeyword(entitySearchInput);
  };

  const handleApplySubAwardSearch = (e) => {
    e.preventDefault();
    setSubAwardDropdownOpen(false);
    setSubAwardPage(0);
    setAppliedSubAwardKeyword(subAwardSearchInput);
    setAppliedSubAwardMatchType(subAwardMatchType);
  };

  const handleClearSubAwardSearch = () => {
    setSubAwardPage(0);
    setSubAwardSearchInput("");
    setAppliedSubAwardKeyword("");
  };

  const handleSubAwardSort = (key) => {
    setSubAwardPage(0);
    setSubAwardSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  };

  const handleFedAccountSort = (key) => {
    setFedAccountPage(0);
    setFedAccountSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  };

  const handleExportCsv = () => {
    if (!award) return;
    const rows =
      sortedSubAwards.length > 0
        ? [
            ["Name", "UEI", "Amount", "Action Date", "Description"],
            ...sortedSubAwards.map((sub) => [
              sub.name,
              sub.uei,
              sub.amount ?? "",
              sub.actionDate,
              sub.description,
            ]),
          ]
        : [
            [
              "Award ID",
              "Contract Number",
              "Vehicle",
              "Total Obligation",
              "Recipient",
              "Parent Recipient",
              "Awarding Agency",
              "Funding Agency",
              "Date Signed",
              "Start Date",
              "End Date",
            ],
            [
              award.awardId || "",
              award.contractNumber || "",
              award.vehicleKey || "",
              award.totalObligation ?? "",
              award.recipientName || "",
              award.parentRecipientName || "",
              award.awardingAgencyName || "",
              award.fundingAgencyName || "",
              award.dateSigned || "",
              award.startDate || "",
              award.endDate || "",
            ],
          ];

    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${award.awardId || `award-${awardId}`}-sub-awards.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isOverviewActive = activeTab === "overview";

  const selectedSubAwardMatchLabel =
    SUB_AWARD_MATCH_OPTIONS.find((opt) => opt.value === subAwardMatchType)
      ?.label || "Contains";
  const appliedSubAwardMatchLabel =
    SUB_AWARD_MATCH_OPTIONS.find(
      (opt) => opt.value === appliedSubAwardMatchType
    )?.label || "Contains";

  const subAwardStartEntry =
    sortedSubAwards.length === 0 ? 0 : subAwardPage * SUB_AWARD_PAGE_SIZE + 1;
  const subAwardEndEntry = Math.min(
    (subAwardPage + 1) * SUB_AWARD_PAGE_SIZE,
    sortedSubAwards.length
  );

  const fedAccountStartEntry =
    sortedFederalAccounts.length === 0
      ? 0
      : fedAccountPage * fedAccountPageSize + 1;
  const fedAccountEndEntry = Math.min(
    (fedAccountPage + 1) * fedAccountPageSize,
    sortedFederalAccounts.length
  );

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col bg-white text-slate-800 lg:flex-row">
      {/* Left Light-Blue Sidebar Rail */}
      <div className="w-full shrink-0 border-b border-blue-100/80 bg-[#e2ecfc] lg:w-64 lg:rounded-tr-2xl lg:border-b-0 lg:border-r">
        <aside className="flex flex-col px-3.5 py-4 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto">
          {/* Award Overview Trigger */}
          <button
            type="button"
            onClick={() => handleOverviewSelect("key-details")}
            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3.5 py-2 text-[13px] transition ${
              isOverviewActive
                ? "bg-[#ffd426] font-semibold text-slate-900 shadow-2xs hover:bg-amber-400"
                : "bg-transparent font-medium text-slate-800 hover:bg-white/60"
            }`}
          >
            <span className="flex items-center gap-2">
              <AwardRibbonIcon />
              <span>Award Overview</span>
            </span>
            <span className="text-sm font-bold leading-none">
              {isOverviewActive ? "›" : "⌄"}
            </span>
          </button>

          <span className="mt-2.5 self-start rounded-full border border-slate-200/80 bg-[#eef4fc] px-3 py-1 text-[11px] font-medium text-slate-600">
            On the same page
          </span>

          {/* Overview Sub-Sections */}
          <nav
            className="mt-2 flex flex-col gap-1 pl-3"
            aria-label="Award sections"
          >
            {OVERVIEW_SECTIONS.map((item) => {
              const isSectionHighlighted =
                isOverviewActive && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOverviewSelect(item.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-left text-[13px] transition ${
                    isSectionHighlighted
                      ? "bg-[#fef9e7] font-semibold text-slate-900"
                      : "font-medium text-slate-700 hover:bg-white/60"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Secondary Tabs */}
          <div className="mt-2.5 flex flex-col gap-1">
            {SECONDARY_TABS.map((tab) => {
              const isTabActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabSelect(tab.id)}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2 text-left text-[13px] transition ${
                    isTabActive
                      ? "bg-[#ffd426] font-semibold text-slate-900 shadow-2xs"
                      : "font-medium text-slate-800 hover:bg-white/60"
                  }`}
                >
                  <SecondaryTabIcon id={tab.id} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Wavy Blue Divider */}
          <div className="my-4 px-1.5" aria-hidden="true">
            <WavyDivider />
          </div>

          {/* Actions Group */}
          <div className="px-1.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
              <BoltSmallIcon />
              <span>ACTIONS</span>
            </div>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1 py-1.5 text-xs font-semibold text-[#1d4ed8] transition hover:bg-white/50"
            >
              <span>Add to Recompetes</span>
              <BadgeSealIcon />
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content Area */}
      <main className="max-w-[1440px] flex-1 px-6 pb-16 lg:px-9">
        {/* Sticky Top Breadcrumb + Award Title Header */}
        <div className="sticky top-0 z-20 -mx-6 mb-5 border-b border-slate-100/80 bg-white/95 px-6 pt-4 pb-3.5 backdrop-blur-xs lg:-mx-9 lg:px-9">
          <div className="mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToAwardsList}
                className="cursor-pointer text-slate-500 hover:text-blue-700 hover:underline"
              >
                Awards
              </button>
              <span className="text-slate-400">›</span>
              <span className="font-semibold text-slate-900">Awards Details</span>
            </div>

            <button
              type="button"
              onClick={handleBack}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 transition hover:text-blue-700"
            >
              <span>←</span>
              <span>Go Back</span>
            </button>
          </div>

          {!loading && !error && award && (
            <header className="flex flex-wrap items-center gap-3">
              <h1 className="text-[26px] font-bold tracking-tight text-[#111827] sm:text-[28px]">
                Award # {award.awardId || awardId}
              </h1>

              {(award.solicitationNumber || award.contractNumber) && (
                <span className="rounded-full border border-amber-300 bg-[#fffbeb] px-3.5 py-1 text-xs font-semibold text-[#b45309]">
                  {award.solicitationIdentifier
                    ? `SOLICITATION NUMBER: ${award.solicitationIdentifier}`
                    : `SOLICITATION NUMBER: --`}
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#0ea5e9]" />
                Active
              </span>
            </header>
          )}
        </div>

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-2xs">
            Loading award details...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && award && (
          <>
            {/* Shared Top Summary Row (Contract Type, Obligated Amount, Dates) */}
            <section
              id="key-details"
              className={`mb-8 grid max-w-5xl scroll-mt-32 grid-cols-1 gap-6 pb-4 md:grid-cols-3 ${
                isOverviewActive ? "border-b border-slate-100" : ""
              }`}
            >
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <ContractTypeIcon />
                  <span>Contract Type</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800">
                  {award.contractType || "DEFINITIVE CONTRACT"}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <DollarCircleIcon />
                  <span>Obligated Amount</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800 tabular-nums">
                  {formatCurrency(award.totalObligation)}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <CalendarSmallIcon />
                  <span>Dates</span>
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#2563eb] text-[9px] font-semibold text-[#2563eb]">
                    i
                  </span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700">
                  <div>Start Date: {formatDate(award.startDate)}</div>
                  <div>End Date: {formatDate(award.endDate)}</div>
                  <div>Potential End Date: {formatDate(award.endDate)}</div>
                </div>
              </div>
            </section>

            {/* Tab 1: Award Overview Body */}
            {isOverviewActive && (
              <>
                {/* Agency Information */}
                <section id="agency-information" className="mb-8 scroll-mt-32">
                  <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                    Agency Information
                  </h2>
                  <div className="flex flex-wrap gap-4">
                    <div className="min-w-[230px] rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-2 text-sm font-semibold text-slate-800">
                        Awarding Agency
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <InfoCircleIcon />
                        <span>{award.awardingAgencyName || "--"}</span>
                      </div>
                    </div>

                    <div className="min-w-[230px] rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-2 text-sm font-semibold text-slate-800">
                        Funding Agency
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <InfoCircleIcon />
                        <span>{award.fundingAgencyName || "--"}</span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Classifications */}
                <section id="classifications" className="mb-8 scroll-mt-32">
                  <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                    Classifications
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-1.5 text-xs font-semibold text-slate-700">
                        NAICS
                      </div>
                      <div className="text-xs leading-relaxed text-slate-600">
                        {award.naics || "--"}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-1.5 text-xs font-semibold text-slate-700">
                        PSC
                      </div>
                      <div className="text-xs leading-relaxed text-slate-600">
                        {award.psc || "--"}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-1.5 text-xs font-semibold text-slate-700">
                        Set - Aside
                      </div>
                      <div className="text-xs leading-relaxed text-slate-600">
                        {award.typeSetAsideDescription || "NO SET-ASIDE USED (NONE)"}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.05)]">
                      <div className="mb-1.5 text-xs font-semibold text-slate-700">
                        Place of Performance
                      </div>
                      <div className="text-xs leading-relaxed text-slate-600">
                        {award.placeOfPerformanceZip4a || "--"}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Description */}
                <section id="description" className="mb-8 scroll-mt-32">
                  <h2 className="mb-2.5 text-lg font-bold text-[#111827]">
                    Description
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                    {award.description || "--"}
                  </p>
                </section>

                {/* Vendor Information */}
                <section id="vendor-information" className="mb-8 scroll-mt-32">
                  <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                    Vendor Information
                  </h2>

                  <div className="mb-4 flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-950 text-xs font-bold text-white">
                      {getInitials(
                        award.recipientName || award.parentRecipientName
                      )}
                    </div>

                    <div>
                      <div className="mb-1.5 text-sm font-semibold text-slate-900">
                        {award.recipientName ||
                          award.parentRecipientName ||
                          "--"}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {vendorSummary?.cageCode &&
                          vendorSummary.cageCode !== "--" && (
                            <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700">
                              Cage Code: {vendorSummary.cageCode}
                            </span>
                          )}
                        {vendorSummary?.uei &&
                          vendorSummary.uei !== "--" && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                              UEI: {vendorSummary.uei}
                            </span>
                          )}
                        {award.naics && (
                          <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                            NAICS: {award.naics}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                        <LocationPinIcon />
                        <span>Address</span>
                      </div>
                      <div className="space-y-0.5 text-xs text-slate-700">
                        <div>
                          {award?.placeOfPerformanceZip4a || "--"}
                        </div>
                        {award.congressionalDistrict && (
                          <div>
                            Congressional District:{" "}
                            {award.congressionalDistrict}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                        <BuildingSmallIcon />
                        <span>Business Types</span>
                      </div>
                      <div className="text-xs text-slate-700">
                        {award?.vendorDoingAsBusinessName &&
                        award.vendorDoingAsBusinessName !== "--"
                          ? award.vendorDoingAsBusinessName
                          : "For Profit Organization"}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                        <UsersSmallIcon />
                        <span>Recipient / Parent</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenSubsidiariesModal}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-blue-400 hover:bg-slate-50"
                      >
                        <span>Subsidiaries</span>
                        <ExternalBoxIcon />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Sub Award Information (Same Page Section) */}
                <section id="sub-award-information" className="scroll-mt-32">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#111827]">
                      Sub Award Information
                    </h2>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                    >
                      <ExportSmallIcon />
                      <span>Export</span>
                    </button>
                  </div>

                  {/* Search by Name Bar (Dropdown + Input + Apply) */}
                  <div className="mb-4">
                    <form
                      onSubmit={handleApplySubAwardSearch}
                      className="mx-auto flex max-w-[680px] items-stretch rounded-lg border border-slate-300 bg-white focus-within:border-[#2f63e8]"
                    >
                      <div ref={subAwardDropdownRef} className="relative">
                        <button
                          type="button"
                          aria-haspopup="listbox"
                          aria-expanded={subAwardDropdownOpen}
                          onClick={() =>
                            setSubAwardDropdownOpen((open) => !open)
                          }
                          className={`flex h-full min-w-[135px] cursor-pointer items-center justify-between gap-3 rounded-l-lg border-r px-4 py-2 text-xs font-medium transition ${
                            subAwardDropdownOpen
                              ? "border-[#2f63e8] text-slate-800 ring-1 ring-[#2f63e8]"
                              : "border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{selectedSubAwardMatchLabel}</span>
                          <ChevronDownIcon open={subAwardDropdownOpen} />
                        </button>

                        {subAwardDropdownOpen && (
                          <ul
                            role="listbox"
                            aria-label="Search match type"
                            className="absolute top-[calc(100%+4px)] left-0 z-30 w-44 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg"
                          >
                            {SUB_AWARD_MATCH_OPTIONS.map((option) => {
                              const isSelected =
                                option.value === subAwardMatchType;
                              return (
                                <li
                                  key={option.value}
                                  role="option"
                                  aria-selected={isSelected}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSubAwardMatchType(option.value);
                                      setSubAwardDropdownOpen(false);
                                    }}
                                    className={`w-full cursor-pointer px-4 py-2 text-left text-xs transition ${
                                      isSelected
                                        ? "bg-[#edf3ff] font-medium text-[#1d4ed8]"
                                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <input
                        type="text"
                        value={subAwardSearchInput}
                        onChange={(e) => setSubAwardSearchInput(e.target.value)}
                        placeholder="Search by Name"
                        aria-label="Search sub awards by name"
                        className="min-w-0 flex-1 px-4 py-2 text-xs text-slate-900 placeholder:italic placeholder:text-slate-400 outline-none"
                      />

                      <button
                        type="submit"
                        className="cursor-pointer rounded-r-lg bg-[#ffd426] px-6 py-2 text-xs font-semibold text-slate-900 transition hover:bg-amber-400"
                      >
                        Apply
                      </button>
                    </form>

                    {isSubAwardFiltered && (
                      <div className="mx-auto mt-2 flex max-w-[680px] items-center gap-2 text-xs text-slate-600">
                        <span>Active search:</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-[#edf3ff] px-3 py-0.5 font-medium text-[#1d4ed8]">
                          <span>
                            {appliedSubAwardMatchLabel}: &ldquo;
                            {appliedSubAwardKeyword.trim()}&rdquo;
                          </span>
                          <button
                            type="button"
                            aria-label="Clear sub award search"
                            onClick={handleClearSubAwardSearch}
                            className="cursor-pointer text-sm font-bold text-[#1d4ed8] hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Showing X to Y of Z entries + Pagination Bar */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                    <div>
                      {sortedSubAwards.length > 0 || isSubAwardFiltered ? (
                        <>
                          Showing{" "}
                          <strong className="font-semibold text-slate-900">
                            {subAwardStartEntry.toLocaleString()}
                          </strong>{" "}
                          to{" "}
                          <strong className="font-semibold text-slate-900">
                            {subAwardEndEntry.toLocaleString()}
                          </strong>{" "}
                          of{" "}
                          <strong className="font-semibold text-slate-900">
                            {totalSubAwardsCount.toLocaleString()}
                          </strong>{" "}
                          entries
                        </>
                      ) : (
                        <>
                          Total Sub Awards:{" "}
                          <strong className="font-semibold text-slate-900">
                            {totalSubAwardsCount.toLocaleString()}
                          </strong>{" "}
                          entries
                        </>
                      )}
                    </div>

                    {subAwardTotalPages > 1 && (
                      <PaginationControls
                        currentPage={subAwardPage}
                        totalPages={subAwardTotalPages}
                        pageNumbers={subAwardPageNumbers}
                        onPageChange={setSubAwardPage}
                      />
                    )}
                  </div>

                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-300 bg-[#dce8fc] text-slate-900">
                          {[
                            { key: "name", label: "Name" },
                            { key: "uei", label: "UEI" },
                            { key: "amount", label: "Amount" },
                            { key: "actionDate", label: "Action Date" },
                            { key: "description", label: "Description" },
                          ].map((col) => {
                            const isActive = subAwardSort.key === col.key;
                            return (
                              <th
                                key={col.key}
                                onClick={() => handleSubAwardSort(col.key)}
                                className="cursor-pointer px-3.5 py-2.5 font-semibold select-none hover:bg-[#cde0fc]"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <span>{col.label}</span>
                                  <span
                                    className={`text-[11px] ${
                                      isActive
                                        ? "font-bold text-blue-600"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {isActive
                                      ? subAwardSort.direction === "asc"
                                        ? "↑"
                                        : "↓"
                                      : "↕"}
                                  </span>
                                </span>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                        {paginatedSubAwards.length > 0 ? (
                          paginatedSubAwards.map((sub) => (
                            <tr key={sub.id} className="hover:bg-slate-50/80">
                              <td className="px-3.5 py-2.5 font-medium text-slate-800">
                                {sub.name}
                              </td>
                              <td className="px-3.5 py-2.5">{sub.uei}</td>
                              <td className="px-3.5 py-2.5 tabular-nums">
                                {formatCurrency(sub.amount)}
                              </td>
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                {sub.actionDate || "--"}
                              </td>
                              <td
                                className="max-w-[360px] truncate px-3.5 py-2.5"
                                title={sub.description}
                              >
                                {sub.description}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-4 py-6 text-center text-slate-500"
                            >
                              {isSubAwardFiltered
                                ? `No sub-award records found matching "${appliedSubAwardKeyword.trim()}".`
                                : totalSubAwardsCount > 0
                                  ? `${totalSubAwardsCount} sub-award records linked to ${award.awardId}.`
                                  : "No sub-award records available."}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {/* Tab 2: Transaction History View */}
            {activeTab === "transaction-history" &&
              Array.isArray(award.transactions) &&
              award.transactions.length > 0 && (
                <section className="mt-2">
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-300 bg-[#dce8fc] text-slate-900">
                          <th className="px-3.5 py-2.5 font-semibold">
                            Modification #
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Action Date
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Obligated Amount
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Description
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                        {award.transactions.map((tx, idx) => (
                          <tr
                            key={tx.id || idx}
                            className="hover:bg-slate-50/70"
                          >
                            <td className="px-3.5 py-2.5">
                              {tx.modificationNumber || "--"}
                            </td>
                            <td className="px-3.5 py-2.5">
                              {formatDate(tx.actionDate)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              {formatCurrency(tx.amount)}
                            </td>
                            <td className="px-3.5 py-2.5">
                              {tx.description || "--"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

            {/* Tab 3: Award Amount View */}
            {activeTab === "award-amount" && awardAmountMetrics && (
              <section className="mt-1">
                <h2 className="mb-4 text-xl font-bold text-[#111827]">
                  Award Amount
                </h2>

                {/* 5 Summary Metric Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    {
                      label: "POTENTIAL AWARD",
                      value: awardAmountMetrics.potentialTotalValueAwar,
                    },
                    {
                      label: "CURRENT AWARD",
                      value: awardAmountMetrics.currentAwardValue,
                    },
                    {
                      label: "OBLIGATED",
                      value: awardAmountMetrics.totalObligation,
                    },
                    {
                      label: "OUTLAYED",
                      value: awardAmountMetrics.outlayedAmount,
                    },
                    {
                      label: "REMAINING",
                      value: awardAmountMetrics.remainingAmount,
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-[0_2px_8px_rgba(15,23,42,0.04)]"
                    >
                      <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                        {card.label}
                      </div>
                      <div
                        className="mt-1.5 text-[22px] font-bold leading-tight text-[#111827] tabular-nums"
                        title={formatCurrency(card.value)}
                      >
                        {formatCompactCurrency(card.value)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Proportional Two-Tone Progress Bar inside Padded Track */}
                <div className="mt-5 rounded-sm border border-slate-100 bg-[#f8fafc] p-2.5">
                  <div className="flex h-6 w-full overflow-hidden bg-[#8eb8fc]">
                    <div
                      className="h-full bg-[#2563eb] transition-all duration-300"
                      style={{ width: `${awardAmountMetrics.filledPercent}%` }}
                      title={`Remaining: ${formatCurrency(
                        awardAmountMetrics.remainingAmount
                      )} / Potential: ${formatCurrency(
                        awardAmountMetrics.potentialTotalValueAwar
                      )}`}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Tab 4: Federal Accounts View */}
            {activeTab === "federal-accounts" && (
              <section className="mt-1">
                <h2 className="mb-4 text-xl font-bold text-[#111827]">
                  Federal Accounts
                </h2>

                {/* Show X Entries selector */}
                <div className="mb-3 flex items-center gap-2 text-xs text-slate-700">
                  <span>Show:</span>
                  <select
                    value={fedAccountPageSize}
                    onChange={(e) => {
                      setFedAccountPageSize(Number(e.target.value));
                      setFedAccountPage(0);
                    }}
                    className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
                  >
                    {[10, 20, 50, 100].map((sizeOption) => (
                      <option key={sizeOption} value={sizeOption}>
                        {sizeOption}
                      </option>
                    ))}
                  </select>
                  <span>Entries</span>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-300 bg-[#dce8fc] text-slate-900">
                        {[
                          {
                            key: "federalAccount",
                            label: "Federal Account",
                            align: "left",
                          },
                          {
                            key: "obligatedAmount",
                            label: "Obligated Amount",
                            align: "right",
                          },
                          {
                            key: "percentageOfTotal",
                            label: "Percentage of Total",
                            align: "right",
                          },
                          {
                            key: "fundingAgency",
                            label: "Funding Agency",
                            align: "left",
                          },
                        ].map((col) => {
                          const isActive = fedAccountSort.key === col.key;
                          return (
                            <th
                              key={col.key}
                              onClick={() => handleFedAccountSort(col.key)}
                              className={`cursor-pointer px-4 py-3 font-semibold select-none hover:bg-[#cde0fc] ${
                                col.align === "right"
                                  ? "text-right"
                                  : "text-left"
                              }`}
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 ${
                                  col.align === "right" ? "justify-end" : ""
                                }`}
                              >
                                <span>{col.label}</span>
                                <span
                                  className={`text-[11px] ${
                                    isActive
                                      ? "font-bold text-blue-600"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {isActive
                                    ? fedAccountSort.direction === "asc"
                                      ? "↑"
                                      : "↓"
                                    : "↕"}
                                </span>
                              </span>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-800">
                      {paginatedFederalAccounts.length > 0 ? (
                        paginatedFederalAccounts.map((acc) => (
                          <tr key={acc.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3">{acc.federalAccount}</td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {formatCurrency(acc.obligatedAmount)}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {formatPercentage(acc.percentageOfTotal)}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center gap-1.5">
                                <InfoCircleIcon />
                                <span className="underline decoration-slate-500 underline-offset-2">
                                  {acc.fundingAgency}
                                </span>
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-6 text-center text-slate-500"
                          >
                            No federal account records available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Showing X to Y of Z entries + Pagination */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div>
                    Showing{" "}
                    <strong className="font-semibold text-slate-900">
                      {fedAccountStartEntry.toLocaleString()}
                    </strong>{" "}
                    to{" "}
                    <strong className="font-semibold text-slate-900">
                      {fedAccountEndEntry.toLocaleString()}
                    </strong>{" "}
                    of{" "}
                    <strong className="font-semibold text-slate-900">
                      {sortedFederalAccounts.length.toLocaleString()}
                    </strong>{" "}
                    entries
                  </div>

                  {fedAccountTotalPages > 0 && (
                    <PaginationControls
                      currentPage={fedAccountPage}
                      totalPages={fedAccountTotalPages}
                      pageNumbers={fedAccountPageNumbers}
                      onPageChange={setFedAccountPage}
                    />
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Subsidiaries / Vendor Details Modal */}
      {isVendorModalOpen && vendorSummary && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vendor-modal-title"
          onClick={() => setIsVendorModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex items-center gap-2.5">
                <BuildingBlueModalIcon />
                <h3
                  id="vendor-modal-title"
                  className="text-lg font-bold text-[#111827]"
                >
                  {vendorSummary.vendorName}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsVendorModalOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xl leading-none text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ×
              </button>
            </div>

            {/* Modal Tabs (Summary / Associated Entities) */}
            <div className="flex items-center gap-6 border-b border-slate-200 px-6">
              <button
                type="button"
                onClick={() => setVendorModalTab("summary")}
                className={`cursor-pointer border-b-2 pb-2.5 text-xs font-semibold transition ${
                  vendorModalTab === "summary"
                    ? "border-[#2563eb] text-[#2563eb]"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                Summary
              </button>

              <button
                type="button"
                onClick={() => setVendorModalTab("associated-entities")}
                className={`cursor-pointer border-b-2 pb-2.5 text-xs font-semibold transition ${
                  vendorModalTab === "associated-entities"
                    ? "border-[#2563eb] text-[#2563eb]"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                Associated Entities
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {vendorModalTab === "summary" ? (
                <dl className="space-y-4 text-xs">
                  {[
                    { label: "UEI", value: vendorSummary.uei },
                    { label: "CAGE Code", value: vendorSummary.cageCode },
                    { label: "DUNS", value: vendorSummary.duns },
                    { label: "Location", value: vendorSummary.location },
                    {
                      label: "Business Type(s)",
                      value: vendorSummary.businessTypes,
                    },
                    {
                      label: "Last Year Obligation",
                      value: vendorSummary.lastYearObligation,
                    },
                    {
                      label: "Total Transactions",
                      value: vendorSummary.totalTransactions,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-baseline justify-between gap-6 py-0.5"
                    >
                      <dt className="font-semibold text-slate-700">
                        {item.label}
                      </dt>
                      <dd className="text-right font-medium text-slate-800 tabular-nums">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div>
                  {/* Centered Keyword Search Bar */}
                  <form
                    onSubmit={handleApplyEntitySearch}
                    className="mx-auto mb-4 flex max-w-md items-stretch"
                  >
                    <input
                      type="text"
                      value={entitySearchInput}
                      onChange={(e) => setEntitySearchInput(e.target.value)}
                      placeholder="Type Keyword"
                      className="min-w-0 flex-1 rounded-l-lg border border-slate-300 px-3.5 py-2 text-xs text-slate-800 placeholder:italic placeholder:text-slate-400 outline-none focus:border-[#2563eb]"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer rounded-r-lg bg-[#ffd426] px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-amber-400"
                    >
                      Apply
                    </button>
                  </form>

                  {/* Associated Entities Table */}
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#dce8fc] text-slate-900">
                          <th className="px-3.5 py-2.5 font-semibold">
                            Vendor Name
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">UEI</th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            CAGE Code
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">DUNS</th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Last Full FY Obligations
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Total Transactions
                          </th>
                          <th className="px-3.5 py-2.5 font-semibold">
                            Location
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                        {filteredAssociatedEntities.length > 0 ? (
                          filteredAssociatedEntities.map((ent) => (
                            <tr key={ent.id} className="hover:bg-slate-50/80">
                              <td className="px-3.5 py-2.5 font-medium text-slate-900">
                                {ent.vendorName}
                              </td>
                              <td className="px-3.5 py-2.5">{ent.uei}</td>
                              <td className="px-3.5 py-2.5">{ent.cageCode}</td>
                              <td className="px-3.5 py-2.5">{ent.duns}</td>
                              <td className="px-3.5 py-2.5 tabular-nums">
                                {ent.lastFullFyObligations}
                              </td>
                              <td className="px-3.5 py-2.5 tabular-nums">
                                {ent.totalTransactions}
                              </td>
                              <td className="px-3.5 py-2.5">{ent.location}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="bg-[#f8fafc]/70 py-14">
                              <div className="flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-5 sm:text-left">
                                <NoRecordsIllustration />
                                <div>
                                  <div className="text-xl font-bold text-slate-800">
                                    No results were found
                                  </div>
                                  <div className="mt-1 text-xs text-slate-500">
                                    No data found based on your selection or
                                    keywords
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PaginationControls({
  currentPage,
  totalPages,
  pageNumbers,
  onPageChange,
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <button
        type="button"
        aria-label="First page"
        disabled={currentPage === 0}
        onClick={() => onPageChange(0)}
        className="cursor-pointer rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        «
      </button>
      <button
        type="button"
        aria-label="Previous page"
        disabled={currentPage === 0}
        onClick={() => onPageChange((p) => Math.max(0, p - 1))}
        className="cursor-pointer rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        ‹
      </button>

      {pageNumbers.map((item, idx) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${idx}`} className="px-1.5 text-slate-400">
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={`min-w-[28px] cursor-pointer rounded px-2 py-1 text-xs font-medium transition ${
              item === currentPage
                ? "bg-[#dbeafe] font-semibold text-[#1d4ed8]"
                : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            {(item + 1).toLocaleString()}
          </button>
        )
      )}

      <button
        type="button"
        aria-label="Next page"
        disabled={currentPage >= totalPages - 1}
        onClick={() => onPageChange((p) => Math.min(totalPages - 1, p + 1))}
        className="cursor-pointer rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        ›
      </button>
      <button
        type="button"
        aria-label="Last page"
        disabled={currentPage >= totalPages - 1}
        onClick={() => onPageChange(totalPages - 1)}
        className="cursor-pointer rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        »
      </button>
    </nav>
  );
}

function ChevronDownIcon({ open }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      className={`text-[#2f63e8] transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExternalBoxIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-slate-700"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M14 4h6m0 0v6m0-6L10 14M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"
      />
    </svg>
  );
}

function BuildingBlueModalIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 21h18M5 21V7l7-4 7 4v14M9 11h2m2 0h2M9 15h2m2 0h2"
      />
    </svg>
  );
}

function NoRecordsIllustration() {
  return (
    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-blue-50/80 text-slate-400">
      <svg
        className="h-11 w-11 text-blue-300"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.5}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 13h6m-3-3v6m-7 4h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-5l-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z"
        />
      </svg>
    </div>
  );
}

function WavyDivider() {
  return (
    <svg
      className="h-2.5 w-full text-[#93c5fd]"
      viewBox="0 0 200 10"
      fill="none"
      preserveAspectRatio="none"
    >
      <path
        d="M0 5 Q 6.25 0, 12.5 5 T 25 5 T 37.5 5 T 50 5 T 62.5 5 T 75 5 T 87.5 5 T 100 5 T 112.5 5 T 125 5 T 137.5 5 T 150 5 T 162.5 5 T 175 5 T 187.5 5 T 200 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ContractTypeIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="9" cy="8" r="3" />
      <path
        strokeLinecap="round"
        d="M4 18c.7-2 2.5-3 5-3s4.3 1 5 3m3-10h3m-3 4h3"
      />
    </svg>
  );
}

function DollarCircleIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="12" cy="12" r="9" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 7v10m2.5-8a2 2 0 0 0-2.5-1c-1.4 0-2.5.8-2.5 2s1.1 1.8 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2a2 2 0 0 1-2.5-1"
      />
    </svg>
  );
}

function CalendarSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path strokeLinecap="round" d="M8 2v4m8-4v4M3 10h18" />
    </svg>
  );
}

function LocationPinIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"
      />
      <circle cx="12" cy="11" r="2" />
    </svg>
  );
}

function BuildingSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 21h16M6 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16M9 9h2m2 0h2M9 13h2m2 0h2"
      />
    </svg>
  );
}

function UsersSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="9" cy="8" r="3" />
      <path
        strokeLinecap="round"
        d="M3 19c.7-2.2 2.8-3.5 6-3.5s5.3 1.3 6 3.5m1-11a2.5 2.5 0 0 1 0 5m2 6c-.4-1.5-1.5-2.5-3-3"
      />
    </svg>
  );
}

function ExportSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-slate-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        d="M12 10v8m0 0-3-3m3 3 3-3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 16.5A4.5 4.5 0 0 0 17.5 8h-.6A6 6 0 1 0 5 14.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoCircleIcon() {
  return (
    <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-slate-500 text-[9px] font-semibold text-slate-700">
      i
    </span>
  );
}

function BoltSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-slate-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"
      />
    </svg>
  );
}

function AwardRibbonIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-900"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="12" cy="8" r="5" />
      <path d="M8.5 12.5 7 21l5-3 5 3-1.5-8.5" />
    </svg>
  );
}

function SecondaryTabIcon({ id }) {
  if (id === "transaction-history") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-800"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 10a8 8 0 0 1 14.9-3M20 4v4h-4M20 14a8 8 0 0 1-14.9 3M4 20v-4h4"
        />
      </svg>
    );
  }

  if (id === "award-amount") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-800"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <circle cx="12" cy="12" r="9" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 7v10m2.5-8a2 2 0 0 0-2.5-1c-1.4 0-2.5.8-2.5 2s1.1 1.8 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2a2 2 0 0 1-2.5-1"
        />
      </svg>
    );
  }

  return (
    <svg
      className="h-4 w-4 shrink-0 text-slate-800"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 21h18M5 21V7l7-4 7 4v14M9 11h2m2 0h2M9 15h2m2 0h2"
      />
    </svg>
  );
}

function BadgeSealIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="text-[#1d4ed8]"
    >
      <path d="M12 2.5 14.8 4l3.2-.2 1.4 2.9 2.6 1.8-.5 3.1.5 3.1-2.6 1.8-1.4 2.9-3.2-.2L12 21.5 9.2 20l-3.2.2-1.4-2.9L2 15.5l.5-3.1L2 9.3l2.6-1.8L6 4.6l3.2.2L12 2.5Z" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}