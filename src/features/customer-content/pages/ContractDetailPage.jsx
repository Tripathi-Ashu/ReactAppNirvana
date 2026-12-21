import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { fetchContractDetail } from "../api/marketIntelApi";

const SIDEBAR_TABS = [
  { id: "overview", label: "Contract Overview" },
  { id: "task-orders", label: "Task Orders" },
];

const MATCH_OPTIONS = [
  { value: "contains", label: "Contains" },
  { value: "starting", label: "Starting" },
  { value: "ending", label: "Ending" },
  { value: "exact", label: "Exact match" },
];

const FILTER_SUB_TABS = [
  { id: "recommended", label: "Recommended" },
  { id: "saved", label: "Saved" },
  { id: "shared", label: "Shared" },
];

const FILTER_CATEGORIES = [
  {
    key: "contracts",
    label: "Contracts",
    type: "multi",
    placeholder: "Select contract",
    locked: true,
  },
  {
    key: "vehicleKey",
    label: "Vehicle",
    type: "multi",
    placeholder: "Select vehicle",
  },
  {
    key: "awardId",
    label: "Award ID",
    type: "multi",
    placeholder: "Select Award",
  },
  {
    key: "totalObligation",
    label: "Total Obligation",
    type: "range",
  },
  {
    key: "naics",
    label: "NAICS",
    type: "multi",
    placeholder: "Select NAICS",
  },
  {
    key: "psc",
    label: "PSC",
    type: "multi",
    placeholder: "Select PSC",
  },
  {
    key: "recipientUei",
    label: "Recipient UEI",
    type: "multi",
    placeholder: "Select Recipient UEI",
  },
  {
    key: "startDate",
    label: "POP Start Date",
    type: "dateRange",
  },
];

const TASK_ORDER_COLUMNS = [
  { key: "vehicleKey", label: "Vehicle", sortable: true },
  { key: "contractNumber", label: "Contract #", type: "link", sortable: true },
  { key: "awardId", label: "Award ID", sortable: true },
  {
    key: "totalObligation",
    label: "Total Obligation",
    type: "currency",
    align: "right",
    sortable: true,
  },
  { key: "parentRecipientName", label: "Parent Recipient Name" },
  { key: "recipientName", label: "Recipient", type: "infoLink" },
  { key: "awardingAgencyName", label: "Awarding Agency", type: "infoLink" },
  { key: "fundingAgencyName", label: "Funding Agency", type: "infoLink" },
  { key: "naics", label: "NAICS", type: "infoLink" },
  { key: "psc", label: "PSC" },
  { key: "subawardCount", label: "Subaward Count", align: "right" },
  { key: "dateSigned", label: "Date Signed", type: "date" },
  { key: "startDate", label: "Start Date", type: "date" },
  { key: "endDate", label: "End Date", type: "date" },
];

function createDefaultFilterClauses(contractNumber) {
  const contractsCat = FILTER_CATEGORIES[0];
  return [
    {
      id: `${contractsCat.key}-0`,
      categoryKey: contractsCat.key,
      enabled: true,
      locked: true,
      values: contractNumber ? [contractNumber] : [],
      inputText: "",
      from: "",
      to: "",
    },
  ];
}

function formatDate(dateStr) {
  if (!dateStr) return "--";
  const raw = String(dateStr).trim();
  if (!raw) return "--";
  const parsed = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(dateInput) {
  if (!dateInput) return "--";
  const parsed =
    dateInput instanceof Date
      ? dateInput
      : new Date(
          String(dateInput).includes("T")
            ? String(dateInput)
            : `${String(dateInput).trim()}T00:00:00`
        );
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const yy = String(parsed.getFullYear()).slice(-2);
  return `${mm}/${dd}/${yy}`;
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

function formatCompactAxis(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "0";
  if (num === 0) return "0";
  if (Math.abs(num) >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(1)}B`;
  if (Math.abs(num) >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
  return String(Number(num.toFixed(1)));
}

function getInitials(name) {
  if (!name) return "";
  const words = String(name).trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function joinParts(parts, separator = ", ") {
  return parts
    .map((p) => (p != null ? String(p).trim() : ""))
    .filter(Boolean)
    .join(separator);
}

function parseCompetitors(rawCompetitors) {
  if (!rawCompetitors) return [];

  if (typeof rawCompetitors === "string") {
    const trimmed = rawCompetitors.trim();
    if (!trimmed || trimmed === "--") return [];

    return trimmed
      .split(
        /,(?!\s*(?:Inc\.?|LLC|L\.L\.C\.|Ltd\.?|Corp\.?|Co\.?|L\.?P\.?|LLP|P\.?C\.?|PLLC)(?:\s*,|\s*$))/i
      )
      .map((name) => name.trim())
      .filter((name) => name && name !== "--")
      .map((name, idx) => ({ id: idx, name }));
  }

  if (Array.isArray(rawCompetitors)) {
    return rawCompetitors
      .flatMap((item, idx) => {
        if (!item) return [];
        if (typeof item === "string") {
          return parseCompetitors(item).map((c, subIdx) => ({
            id: `${idx}-${subIdx}`,
            name: c.name,
          }));
        }
        const name =
          item.name ||
          item.vendorName ||
          item.recipientName ||
          item.companyName ||
          "";
        return name && name !== "--"
          ? [{ id: item.id ?? idx, name: String(name).trim() }]
          : [];
      });
  }

  return [];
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

function matchesKeyword(value, keyword, matchType) {
  const text = String(value ?? "").toLowerCase();
  const kw = keyword.toLowerCase();
  if (!kw) return true;
  if (matchType === "starting") return text.startsWith(kw);
  if (matchType === "ending") return text.endsWith(kw);
  if (matchType === "exact") return text === kw;
  return text.includes(kw);
}

function normalizeIsoDateOnly(dateStr) {
  if (!dateStr) return "";
  const raw = String(dateStr).trim();
  if (!raw) return "";
  return raw.includes("T") ? raw.split("T")[0] : raw.slice(0, 10);
}

export default function ContractDetailPage() {
  const { contractNumber: routeContractNumber, id: routeId } = useParams();
  const contractNumber = routeContractNumber || routeId;
  const navigate = useNavigate();
  const location = useLocation();

  const accountCode = useMemo(
    () =>
      new URLSearchParams(location.search).get(
        "accountExternalReferenceCode"
      ) || "",
    [location.search]
  );

  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // Subsidiaries modal state
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [vendorModalTab, setVendorModalTab] = useState("associated-entities");
  const [entitySearchInput, setEntitySearchInput] = useState("");
  const [appliedEntityKeyword, setAppliedEntityKeyword] = useState("");

  // Task Orders tab state
  const [taskOrderMode, setTaskOrderMode] = useState("keyword");
  const [taskMatchType, setTaskMatchType] = useState("contains");
  const [taskSearchInput, setTaskSearchInput] = useState("");
  const [appliedTaskKeyword, setAppliedTaskKeyword] = useState("");
  const [appliedTaskMatchType, setAppliedTaskMatchType] = useState("contains");

  // Task Orders Filter Builder state (only Contracts category open by default)
  const [filterSubTab, setFilterSubTab] = useState("recommended");
  const [filterClauses, setFilterClauses] = useState(() =>
    createDefaultFilterClauses(contractNumber)
  );
  const [appliedFilterClauses, setAppliedFilterClauses] = useState(null);
  const [savedFilters, setSavedFilters] = useState([]);
  const [isSavingFilter, setIsSavingFilter] = useState(false);
  const [saveFilterName, setSaveFilterName] = useState("");

  const [taskOrderSort, setTaskOrderSort] = useState({
    key: "totalObligation",
    direction: "desc",
  });
  const [taskOrderPage, setTaskOrderPage] = useState(0);
  const [taskOrderPageSize, setTaskOrderPageSize] = useState(20);
  const [jumpToPageInput, setJumpToPageInput] = useState("");

  useEffect(() => {
    if (!contractNumber) {
      setError("Contract Number is required");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setActiveTab("overview");
    setTaskOrderPage(0);
    setFilterClauses(createDefaultFilterClauses(contractNumber));
    setAppliedFilterClauses(null);

    fetchContractDetail(contractNumber, controller.signal, accountCode)
      .then((data) => {
        setContract(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load contract details.");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [contractNumber, accountCode]);

  useEffect(() => {
    if (!isVendorModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsVendorModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isVendorModalOpen]);

  const normalized = useMemo(() => {
    if (!contract) return null;

    const num = contract.contractNumber || contractNumber;
    const title =
      contract.contractTitle ||
      contract.title ||
      contract.vehicleTitle ||
      "";
    const summary =
      contract.summary ||
      contract.description ||
      contract.contractDescription ||
      title ||
      "--";

    const startDate = contract.startDate || contract.effectiveDate || "";
    const endDate =
      contract.endDate ||
      contract.potentialEndDate ||
      contract.expirationDate ||
      "";

    const recipientName =
      contract.recipientName || contract.vendorName || "--";
    const parentRecipientName =
      contract.parentRecipientName || recipientName || "--";
    const solicitationNumber =
      contract.solicitationNumber || contract.solicitationIdentifier || "--";
    const awardingAgencyName =
      contract.awardingAgencyName || contract.awardingAgency || "--";
    const fundingAgencyName =
      contract.fundingAgencyName || contract.fundingAgency || "--";

    // Vendor Details
    const cageCode =
      contract.cageCode ||
      contract.recipientCageCode ||
      contract.vendorCageCode ||
      "";
    const uei =
      contract.uei || contract.recipientUei || contract.vendorUei || "";
    const parentUei = contract.recipientParentUei || uei || "";
    const duns =
      contract.duns || contract.recipientDuns || contract.vendorDuns || "--";
    const primaryNaics =
      contract.primaryNaics || contract.naicsCode || contract.naics || "";
    const address =
      contract.vendorLocation ||
      contract.recipientLocation ||
      contract.recipientAddress ||
      joinParts([
        contract.recipientAddressLine1 || contract.addressLine1,
        contract.cityName || contract.recipientCity,
        contract.stateName || contract.recipientState,
        contract.countryCode || contract.countryName || contract.recipientCountry,
        contract.recipientZip || contract.zipCode || contract.postalCode,
      ]) ||
      "--";

    const rawBusinessType =
      contract.businessType ??
      contract.businessTypes ??
      contract.recipientBusinessType ??
      contract.recipientBusinessTypes;
    const businessType = Array.isArray(rawBusinessType)
      ? rawBusinessType.filter(Boolean).join(", ") || "--"
      : rawBusinessType
        ? String(rawBusinessType)
        : "--";

    const recipientDoingBusinessAsName =
      contract.recipientDoingBusinessAsName
        ? String(contract.recipientDoingBusinessAsName).trim()
        : "--";

    const rawLastYearObligation =
      contract.lastYearObligation ??
      contract.lastFullFyObligations ??
      contract.totalObligation ??
      null;
    const lastYearObligation =
      rawLastYearObligation !== null &&
      rawLastYearObligation !== undefined &&
      rawLastYearObligation !== ""
        ? formatCurrency(rawLastYearObligation)
        : "--";

    const totalTransactions =
      contract.totalTransactions ??
      contract.transactionCount ??
      contract.numberOfActions ??
      "--";

    const rawAssociated =
      contract.associatedEntities ||
      contract.subsidiaries ||
      contract.childRecipients ||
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
            ent.lastFullFyObligations ?? ent.lastYearObligation ?? "--",
          totalTransactions:
            ent.totalTransactions ?? ent.transactionCount ?? "--",
          location: ent.location || "--",
        }))
      : [];

    // Competitors list (supports comma-separated string or array)
    const competitors = parseCompetitors(
      contract.competitor ?? contract.topCompetitor
    );

    // Spending Over Time series
    const rawSpending =
      contract.spendingOverTime ||
      contract.spendOverTime ||
      contract.fiscalYearSpending ||
      contract.statistics ||
      [];
    const spendingSeries = Array.isArray(rawSpending)
      ? rawSpending
          .map((pt, idx) => {
            const rawFy =
              pt.fiscalYear ?? pt.fy ?? pt.year ?? pt.label ?? "";
            const fyLabel = rawFy
              ? String(rawFy).startsWith("FY")
                ? String(rawFy)
                : `FY${rawFy}`
              : `FY${idx + 1}`;
            return {
              label: fyLabel,
              spend: Number(
                pt.obligatedAmount ?? pt.totalObligation ?? pt.spend ?? pt.amount ?? 0
              ),
              count: Number(
                pt.contractCount ?? pt.awardCount ?? pt.count ?? 0
              ),
            };
          })
          .filter((pt) => !Number.isNaN(pt.spend))
      : [];

    // Task Orders list
    const rawTaskOrders =
      contract.taskOrders ||
      contract.taskOrderList ||
      contract.orders ||
      contract.awards ||
      contract.childAwards ||
      [];
    const taskOrders = Array.isArray(rawTaskOrders)
      ? rawTaskOrders.map((to, idx) => ({
          id: to.id ?? to.awardId ?? idx,
          vehicleKey:
            to.vehicleKey || to.vehicle || contract.vehicleKey || "--",
          contractNumber: to.contractNumber || num,
          awardId: to.awardId || to.taskOrderNumber || to.piid || "--",
          totalObligation:
            to.totalObligation ?? to.obligatedAmount ?? to.amount ?? null,
          parentRecipientName: to.parentRecipientName || "--",
          recipientName: to.recipientName || recipientName,
          recipientUei: to.recipientUei || to.uei || uei || "",
          awardingAgencyName: to.awardingAgencyName || awardingAgencyName,
          fundingAgencyName: to.fundingAgencyName || fundingAgencyName,
          naics: to.naics || to.naicsDescription || primaryNaics || "--",
          psc: to.psc || to.pscDescription || "--",
          subawardCount: to.subawardCount ?? 0,
          dateSigned: to.dateSigned || to.actionDate || "",
          startDate: to.startDate || "",
          endDate: to.endDate || "",
        }))
      : [];

    return {
      contractNumber: num,
      title,
      summary,
      startDate,
      endDate,
      recipientName,
      parentRecipientName,
      solicitationNumber,
      awardingAgencyName,
      fundingAgencyName,
      cageCode,
      uei,
      parentUei,
      duns,
      primaryNaics,
      address,
      businessType,
      recipientDoingBusinessAsName,
      lastYearObligation,
      totalTransactions,
      associatedEntities,
      competitors,
      spendingSeries,
      taskOrders,
    };
  }, [contract, contractNumber]);

  // Suggestions per filter category derived from task orders
  const filterValueSuggestions = useMemo(() => {
    if (!normalized) return {};
    const collectUnique = (selector) =>
      Array.from(
        new Set(
          normalized.taskOrders
            .map(selector)
            .map((v) => (v != null ? String(v).trim() : ""))
            .filter((v) => v && v !== "--")
        )
      );

    return {
      vehicleKey: collectUnique((r) => r.vehicleKey),
      awardId: collectUnique((r) => r.awardId),
      naics: collectUnique((r) => r.naics),
      psc: collectUnique((r) => r.psc),
      recipientUei: collectUnique((r) => r.recipientUei),
    };
  }, [normalized]);

  // Task Orders filtering, sorting & pagination
  const filteredAndSortedTaskOrders = useMemo(() => {
    if (!normalized) return [];
    let list = [...normalized.taskOrders];

    if (taskOrderMode === "keyword" && appliedTaskKeyword.trim()) {
      const kw = appliedTaskKeyword.trim();
      list = list.filter((row) =>
        [
          row.vehicleKey,
          row.contractNumber,
          row.awardId,
          row.parentRecipientName,
          row.recipientName,
          row.awardingAgencyName,
          row.fundingAgencyName,
        ].some((val) => matchesKeyword(val, kw, appliedTaskMatchType))
      );
    }

    if (taskOrderMode === "filter" && Array.isArray(appliedFilterClauses)) {
      appliedFilterClauses.forEach((clause) => {
        if (!clause.enabled || clause.locked) return;

        if (
          clause.categoryKey === "vehicleKey" ||
          clause.categoryKey === "awardId" ||
          clause.categoryKey === "naics" ||
          clause.categoryKey === "psc" ||
          clause.categoryKey === "recipientUei"
        ) {
          const searchTerms = [
            ...(Array.isArray(clause.values) ? clause.values : []),
            ...(clause.inputText?.trim() ? [clause.inputText.trim()] : []),
          ].map((v) => v.toLowerCase());

          if (searchTerms.length > 0) {
            list = list.filter((row) => {
              const cellVal = String(row[clause.categoryKey] ?? "").toLowerCase();
              return searchTerms.some((term) => cellVal.includes(term));
            });
          }
        } else if (clause.categoryKey === "totalObligation") {
          const minVal =
            clause.from !== "" && !Number.isNaN(Number(clause.from))
              ? Number(clause.from)
              : null;
          const maxVal =
            clause.to !== "" && !Number.isNaN(Number(clause.to))
              ? Number(clause.to)
              : null;

          if (minVal !== null) {
            list = list.filter(
              (row) =>
                row.totalObligation !== null &&
                Number(row.totalObligation) >= minVal
            );
          }
          if (maxVal !== null) {
            list = list.filter(
              (row) =>
                row.totalObligation !== null &&
                Number(row.totalObligation) <= maxVal
            );
          }
        } else if (clause.categoryKey === "startDate") {
          const fromDate = normalizeIsoDateOnly(clause.from);
          const toDate = normalizeIsoDateOnly(clause.to);

          if (fromDate) {
            list = list.filter((row) => {
              const rowDate = normalizeIsoDateOnly(row.startDate);
              return rowDate && rowDate >= fromDate;
            });
          }
          if (toDate) {
            list = list.filter((row) => {
              const rowDate = normalizeIsoDateOnly(row.startDate);
              return rowDate && rowDate <= toDate;
            });
          }
        }
      });
    }

    const isSortableKey = TASK_ORDER_COLUMNS.some(
      (col) => col.key === taskOrderSort.key && col.sortable
    );

    if (taskOrderSort.key && isSortableKey) {
      const { key, direction } = taskOrderSort;
      list.sort((a, b) => {
        const valA = a[key];
        const valB = b[key];
        if (valA == null && valB == null) return 0;
        if (valA == null) return 1;
        if (valB == null) return -1;

        const numA = Number(valA);
        const numB = Number(valB);
        const cmp =
          key === "totalObligation" && !Number.isNaN(numA) && !Number.isNaN(numB)
            ? numA - numB
            : String(valA).localeCompare(String(valB), undefined, {
                numeric: true,
                sensitivity: "base",
              });

        return direction === "asc" ? cmp : -cmp;
      });
    }

    return list;
  }, [
    normalized,
    taskOrderMode,
    appliedTaskKeyword,
    appliedTaskMatchType,
    appliedFilterClauses,
    taskOrderSort,
  ]);

  const taskOrderTotalPages = Math.ceil(
    filteredAndSortedTaskOrders.length / taskOrderPageSize
  );

  const paginatedTaskOrders = useMemo(() => {
    const start = taskOrderPage * taskOrderPageSize;
    return filteredAndSortedTaskOrders.slice(start, start + taskOrderPageSize);
  }, [filteredAndSortedTaskOrders, taskOrderPage, taskOrderPageSize]);

  const taskOrderPageNumbers = useMemo(
    () => buildPageNumbers(taskOrderPage, taskOrderTotalPages),
    [taskOrderPage, taskOrderTotalPages]
  );

  const filteredAssociatedEntities = useMemo(() => {
    if (!normalized) return [];
    const kw = appliedEntityKeyword.trim().toLowerCase();
    if (!kw) return normalized.associatedEntities;
    return normalized.associatedEntities.filter((ent) =>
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
  }, [normalized, appliedEntityKeyword]);

  const goToContractsList = () => {
    navigate({ pathname: "..", search: location.search }, { relative: "path" });
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      goToContractsList();
    }
  };

  const handleTaskOrderSort = (key) => {
    const targetCol = TASK_ORDER_COLUMNS.find((col) => col.key === key);
    if (!targetCol?.sortable) return;
    setTaskOrderPage(0);
    setTaskOrderSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  };

  const handleApplyTaskSearch = (e) => {
    e.preventDefault();
    setTaskOrderPage(0);
    setAppliedTaskKeyword(taskSearchInput);
    setAppliedTaskMatchType(taskMatchType);
  };

  // Filter Builder Handlers
  const handleToggleFilterClause = (clauseId) => {
    setFilterClauses((prev) =>
      prev.map((c) =>
        c.id === clauseId && !c.locked ? { ...c, enabled: !c.enabled } : c
      )
    );
  };

  const handleDeleteFilterClause = (clauseId) => {
    setFilterClauses((prev) =>
      prev.filter((c) => c.id !== clauseId || c.locked)
    );
  };

  const handleChangeClauseCategory = (clauseId, newCategoryKey) => {
    setFilterClauses((prev) =>
      prev.map((c) =>
        c.id === clauseId && !c.locked
          ? {
              ...c,
              categoryKey: newCategoryKey,
              values: [],
              inputText: "",
              from: "",
              to: "",
            }
          : c
      )
    );
  };

  const handleClauseInputChange = (clauseId, field, value) => {
    setFilterClauses((prev) =>
      prev.map((c) => (c.id === clauseId ? { ...c, [field]: value } : c))
    );
  };

  const handleAddClauseValue = (clauseId) => {
    setFilterClauses((prev) =>
      prev.map((c) => {
        if (c.id !== clauseId) return c;
        const val = c.inputText.trim();
        if (!val) return c;
        const alreadyExists = c.values.some(
          (existing) => existing.toLowerCase() === val.toLowerCase()
        );
        return {
          ...c,
          values: alreadyExists ? c.values : [...c.values, val],
          inputText: "",
        };
      })
    );
  };

  const handleRemoveClauseValue = (clauseId, valueToRemove) => {
    setFilterClauses((prev) =>
      prev.map((c) =>
        c.id === clauseId && !c.locked
          ? { ...c, values: c.values.filter((v) => v !== valueToRemove) }
          : c
      )
    );
  };

  const unusedFilterCategories = useMemo(() => {
    const usedKeys = new Set(filterClauses.map((c) => c.categoryKey));
    return FILTER_CATEGORIES.filter(
      (cat) => !cat.locked && !usedKeys.has(cat.key)
    );
  }, [filterClauses]);

  const handleAddFilterClause = (afterIndex = null) => {
    const nextCat = unusedFilterCategories[0];
    if (!nextCat) return;

    const newClause = {
      id: `${nextCat.key}-${Date.now()}`,
      categoryKey: nextCat.key,
      enabled: true,
      locked: false,
      values: [],
      inputText: "",
      from: "",
      to: "",
    };

    setFilterClauses((prev) => {
      if (typeof afterIndex === "number") {
        const next = [...prev];
        next.splice(afterIndex + 1, 0, newClause);
        return next;
      }
      return [...prev, newClause];
    });
  };

  const handleRestoreDefaultFilters = () => {
    const reset = createDefaultFilterClauses(
      normalized?.contractNumber || contractNumber
    );
    setFilterClauses(reset);
    setAppliedFilterClauses(null);
    setTaskOrderPage(0);
  };

  const handleApplyFilters = () => {
    const committedClauses = filterClauses.map((c) => {
      const pending = c.inputText?.trim();
      if (pending && !c.locked) {
        const exists = c.values.some(
          (v) => v.toLowerCase() === pending.toLowerCase()
        );
        return {
          ...c,
          values: exists ? c.values : [...c.values, pending],
          inputText: "",
        };
      }
      return c;
    });
    setFilterClauses(committedClauses);
    setAppliedFilterClauses(committedClauses);
    setTaskOrderPage(0);
  };

  const handleConfirmSaveFilter = (e) => {
    e.preventDefault();
    const label = saveFilterName.trim();
    if (!label) return;
    setSavedFilters((prev) => [
      ...prev,
      {
        id: `saved-${Date.now()}`,
        name: label,
        clauses: filterClauses.map((c) => ({ ...c, values: [...c.values] })),
      },
    ]);
    setSaveFilterName("");
    setIsSavingFilter(false);
  };

  const handleJumpToPage = (e) => {
    e.preventDefault();
    const target = Number(jumpToPageInput);
    if (!Number.isNaN(target) && target >= 1 && target <= taskOrderTotalPages) {
      setTaskOrderPage(target - 1);
      setJumpToPageInput("");
    }
  };

  const handleExportTaskOrdersCsv = () => {
    if (filteredAndSortedTaskOrders.length === 0) return;
    const headers = TASK_ORDER_COLUMNS.map((c) => `"${c.label}"`).join(",");
    const rows = filteredAndSortedTaskOrders.map((row) =>
      TASK_ORDER_COLUMNS.map(
        (c) => `"${String(row[c.key] ?? "").replace(/"/g, '""')}"`
      ).join(",")
    );
    const blob = new Blob([[headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${normalized?.contractNumber || contractNumber}-task-orders.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenSubsidiariesModal = () => {
    setVendorModalTab("associated-entities");
    setEntitySearchInput("");
    setAppliedEntityKeyword("");
    setIsVendorModalOpen(true);
  };

  const taskStartEntry =
    filteredAndSortedTaskOrders.length === 0
      ? 0
      : taskOrderPage * taskOrderPageSize + 1;
  const taskEndEntry = Math.min(
    (taskOrderPage + 1) * taskOrderPageSize,
    filteredAndSortedTaskOrders.length
  );

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col bg-white text-slate-800 lg:flex-row">
      {/* Left Light-Blue Sidebar Rail */}
      <div className="w-full shrink-0 border-b border-blue-100/80 bg-[#e2ecfc] lg:w-64 lg:rounded-tr-2xl lg:border-b-0 lg:border-r">
        <aside className="flex flex-col px-3.5 py-4 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto">
          <nav className="flex flex-col gap-1.5" aria-label="Contract navigation">
            {SIDEBAR_TABS.map((tab) => {
              const isTabActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2 text-left text-[13px] transition ${
                    isTabActive
                      ? "bg-[#ffd426] font-semibold text-slate-900 shadow-2xs"
                      : "font-medium text-slate-800 hover:bg-white/60"
                  }`}
                >
                  {tab.id === "overview" ? (
                    <ContractOverviewIcon />
                  ) : (
                    <TaskOrdersIcon />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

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

      {/* Main Content Area (min-w-0 prevents wide tables from stretching beyond viewport) */}
      <main className="min-w-0 max-w-[1440px] flex-1 px-6 pb-16 lg:px-9">
        {/* Sticky Top Breadcrumb + Contract Title Header */}
        <div className="sticky top-0 z-20 -mx-6 mb-5 border-b border-slate-100/80 bg-white/95 px-6 pt-4 pb-3.5 backdrop-blur-xs lg:-mx-9 lg:px-9">
          <div className="mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToContractsList}
                className="cursor-pointer text-slate-500 hover:text-blue-700 hover:underline"
              >
                Contracts
              </button>
              <span className="text-slate-400">›</span>
              <span className="font-semibold text-slate-900">
                Contract Details
              </span>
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

          {!loading && !error && normalized && (
            <header>
              <h1 className="text-[26px] font-bold tracking-tight text-[#111827] sm:text-[28px]">
                Contract # {normalized.contractNumber}
              </h1>
              {normalized.title && (
                <p className="mt-1 text-xs text-slate-600 sm:text-[13px]">
                  {normalized.title}
                </p>
              )}
            </header>
          )}
        </div>

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-2xs">
            Loading contract details...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && normalized && (
          <>
            {/* Shared Top Summary Row (Dates, Recipient Name, Solicitation #, Agencies) */}
            <section className="mb-8 grid grid-cols-1 gap-6 border-b border-slate-100 pb-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <CalendarSmallIcon />
                  <span>Dates</span>
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#2563eb] text-[9px] font-semibold text-[#2563eb]">
                    i
                  </span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700">
                  <div>Start Date: {formatDate(normalized.startDate)}</div>
                  <div>End Date: {formatDate(normalized.endDate)}</div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <UsersSmallIcon />
                  <span>Recipient Name</span>
                </div>
                <div className="flex items-center gap-1.5 text-[13px] text-slate-800">
                  <InfoCircleIcon />
                  <span className="underline decoration-slate-500 underline-offset-2">
                    {normalized.recipientName}
                  </span>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <SolicitationSmallIcon />
                  <span>Solicitation #</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800">
                  {normalized.solicitationNumber}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <BuildingSmallIcon />
                  <span>Agencies</span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <span>Awarding:</span>
                    <InfoCircleIcon />
                    <span className="underline decoration-slate-500 underline-offset-2">
                      {normalized.awardingAgencyName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span>Funding:</span>
                    <InfoCircleIcon />
                    <span className="underline decoration-slate-500 underline-offset-2">
                      {normalized.fundingAgencyName}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Tab 1: Contract Overview */}
            {activeTab === "overview" && (
              <div className="space-y-9">
                <section>
                  <h2 className="mb-5 text-xl font-bold text-[#111827]">
                    Contract Overview
                  </h2>

                  {/* Summary */}
                  <div className="mb-7">
                    <h3 className="mb-2 text-base font-semibold text-[#111827]">
                      Summary
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                      {normalized.summary}
                    </p>
                  </div>

                  {/* Timeline */}
                  <div className="mb-8">
                    <h3 className="mb-4 text-base font-semibold text-[#111827]">
                      Timeline
                    </h3>
                    <ContractTimeline
                      startDate={normalized.startDate}
                      endDate={normalized.endDate}
                    />
                  </div>

                  {/* Statistics (Spending Over Time) */}
                  <div className="mb-9">
                    <h3 className="mb-1 text-base font-semibold text-[#111827]">
                      Statistics
                    </h3>
                    <p className="mb-4 text-xs text-slate-600">
                      Spending over time.
                    </p>
                    <SpendingOverTimeChart series={normalized.spendingSeries} />
                  </div>

                  {/* Vendor Details */}
                  <div className="mb-9">
                    <h3 className="mb-3.5 text-base font-semibold text-[#111827]">
                      Vendor Details
                    </h3>

                    <div className="mb-4 flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700">
                        {getInitials(normalized.recipientName)}
                      </div>

                      <div>
                        <div className="mb-1.5 text-sm font-semibold text-[#111827]">
                          {normalized.recipientName}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {normalized.cageCode && (
                            <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-0.5 text-[11px] font-semibold text-purple-700">
                              Cage Code: {normalized.cageCode}
                            </span>
                          )}
                          {normalized.uei && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-[11px] font-semibold text-amber-700">
                              UEI: {normalized.uei}
                            </span>
                          )}
                          {normalized.primaryNaics && (
                            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-0.5 text-[11px] font-semibold text-sky-700">
                              Primary NAICS: {normalized.primaryNaics}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                          <LocationPinIcon />
                          <span>Address</span>
                        </div>
                        <div className="text-xs text-slate-700">
                          {normalized.address}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                          <BuildingSmallIcon />
                          <span>Business Type</span>
                        </div>
                        <div className="text-xs text-slate-700">
                          {normalized.recipientDoingBusinessAsName}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-700 uppercase">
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
                  </div>

                  {/* Competitors */}
                  <div>
                    <h3 className="mb-4 text-base font-semibold text-[#111827]">
                      Competitors
                    </h3>
                    {normalized.competitors.length > 0 ? (
                      <ul className="space-y-3">
                        {normalized.competitors.map((comp, idx) => (
                          <li
                            key={comp.id}
                            className="flex items-center gap-3.5"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#eef4fc] text-xs font-semibold text-slate-700">
                              {idx + 1}
                            </span>
                            <span className="text-sm text-slate-700">
                              {comp.name}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-xs text-slate-500">--</div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* Tab 2: Task Orders */}
            {activeTab === "task-orders" && (
              <section className="mt-1">
                {/* Header + Keyword/Filter Toggle + Export */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <h2 className="text-xl font-bold text-[#111827]">
                      Task Orders
                    </h2>

                    <div className="inline-flex rounded-lg border border-slate-300 bg-white shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setTaskOrderMode("keyword")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-l-lg px-3.5 py-1.5 text-xs font-medium transition ${
                          taskOrderMode === "keyword"
                            ? "border border-[#2f63e8] bg-[#edf3ff] text-[#1d4ed8]"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <SearchSmallIcon />
                        <span>Keyword</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskOrderMode("filter")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-r-lg px-3.5 py-1.5 text-xs font-medium transition ${
                          taskOrderMode === "filter"
                            ? "border border-[#2f63e8] bg-[#edf3ff] text-[#1d4ed8]"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <FilterSmallIcon />
                        <span>Filter</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportTaskOrdersCsv}
                    disabled={filteredAndSortedTaskOrders.length === 0}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ExportSmallIcon />
                    <span>Export</span>
                  </button>
                </div>

                {/* Mode A: Keyword Search Bar */}
                {taskOrderMode === "keyword" && (
                  <form
                    onSubmit={handleApplyTaskSearch}
                    className="mx-auto mb-5 flex max-w-3xl items-stretch rounded-lg border border-slate-300 bg-white focus-within:border-[#2f63e8]"
                  >
                    <select
                      value={taskMatchType}
                      onChange={(e) => setTaskMatchType(e.target.value)}
                      aria-label="Match type"
                      className="cursor-pointer rounded-l-lg border-r border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 outline-none"
                    >
                      {MATCH_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={taskSearchInput}
                      onChange={(e) => setTaskSearchInput(e.target.value)}
                      placeholder="Type Vehicle, Contract, Award Id, Awarding Office, Funding Office, Recipient"
                      className="min-w-0 flex-1 px-3.5 py-2 text-xs text-slate-900 placeholder:italic placeholder:text-slate-400 outline-none"
                    />

                    <button
                      type="submit"
                      className="cursor-pointer rounded-r-lg bg-[#ffd426] px-5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-amber-400"
                    >
                      Apply
                    </button>
                  </form>
                )}

                {/* Mode B: Choose a Filter Builder Panel */}
                {taskOrderMode === "filter" && (
                  <div className="mb-6 w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                    {/* Filter Header + Recommended / Saved / Shared Tabs */}
                    <div className="flex flex-wrap items-center gap-6 border-b border-blue-200/80 pb-4">
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-800">
                          Choose a Filter
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Based on your selection, options &amp; filter inputs
                          may change.
                        </p>
                      </div>

                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50/70 p-0.5">
                        {FILTER_SUB_TABS.map((subTab) => {
                          const isSelected = filterSubTab === subTab.id;
                          return (
                            <button
                              key={subTab.id}
                              type="button"
                              onClick={() => setFilterSubTab(subTab.id)}
                              className={`cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium transition ${
                                isSelected
                                  ? "bg-white font-semibold text-[#1d4ed8] shadow-2xs"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {subTab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {filterSubTab === "recommended" && (
                      <>
                        {/* Filter Clauses Grid */}
                        <div className="mt-4 overflow-x-auto">
                          <div className="min-w-[660px]">
                            {/* Column Headers */}
                            <div className="mb-2.5 grid grid-cols-[40px_48px_40px_200px_minmax(0,1fr)] items-center gap-3 px-1 text-xs font-semibold text-slate-700">
                              <div>Add</div>
                              <div>Delete</div>
                              <div>Use</div>
                              <div>Category</div>
                              <div>Value</div>
                            </div>

                            {/* Clause Rows */}
                            <div className="space-y-2.5">
                              {filterClauses.map((clause, rowIdx) => {
                                const catMeta =
                                  FILTER_CATEGORIES.find(
                                    (c) => c.key === clause.categoryKey
                                  ) || FILTER_CATEGORIES[1];

                                return (
                                  <div
                                    key={clause.id}
                                    className="grid grid-cols-[40px_48px_40px_200px_minmax(0,1fr)] items-center gap-3 px-1"
                                  >
                                    {/* Add Column (green + on all rows until the last category is added) */}
                                    <div className="flex items-center justify-center">
                                      {unusedFilterCategories.length > 0 && (
                                        <button
                                          type="button"
                                          aria-label="Add filter clause"
                                          onClick={() => handleAddFilterClause(rowIdx)}
                                          className="cursor-pointer text-xl font-bold leading-none text-[#16a34a] transition hover:text-emerald-700"
                                        >
                                          +
                                        </button>
                                      )}
                                    </div>

                                    {/* Delete Column */}
                                    <div className="flex items-center justify-center">
                                      {!clause.locked && (
                                        <button
                                          type="button"
                                          aria-label={`Delete ${catMeta.label} filter`}
                                          onClick={() =>
                                            handleDeleteFilterClause(clause.id)
                                          }
                                          className="cursor-pointer p-1 text-sm font-bold text-red-500 transition hover:text-red-700"
                                        >
                                          ✕
                                        </button>
                                      )}
                                    </div>

                                    {/* Use Checkbox */}
                                    <div className="flex items-center">
                                      <input
                                        type="checkbox"
                                        checked={clause.enabled}
                                        onChange={() =>
                                          handleToggleFilterClause(clause.id)
                                        }
                                        aria-label={`Use ${catMeta.label} filter`}
                                        className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2563eb]"
                                      />
                                    </div>

                                    {/* Category Box */}
                                    <div>
                                      {clause.locked ? (
                                        <div className="rounded-md border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-medium text-slate-700">
                                          {catMeta.label}
                                        </div>
                                      ) : (
                                        <select
                                          value={clause.categoryKey}
                                          onChange={(e) =>
                                            handleChangeClauseCategory(
                                              clause.id,
                                              e.target.value
                                            )
                                          }
                                          aria-label="Filter category"
                                          className="w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-[#2563eb]"
                                        >
                                          {FILTER_CATEGORIES.filter(
                                            (c) =>
                                              !c.locked &&
                                              (c.key === clause.categoryKey ||
                                                !filterClauses.some(
                                                  (fc) => fc.categoryKey === c.key
                                                ))
                                          ).map((opt) => (
                                            <option
                                              key={opt.key}
                                              value={opt.key}
                                            >
                                              {opt.label}
                                            </option>
                                          ))}
                                        </select>
                                      )}
                                    </div>

                                    {/* Value Box */}
                                    <div className="min-w-0">
                                      {clause.locked ? (
                                        <div className="flex min-h-[34px] items-center justify-between rounded-md border border-slate-300 bg-slate-100 px-3 py-1.5">
                                          <div className="flex flex-wrap gap-1.5">
                                            {clause.values.map((val) => (
                                              <span
                                                key={val}
                                                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                                              >
                                                {val}
                                              </span>
                                            ))}
                                          </div>
                                          <span className="text-sm font-semibold text-slate-500">
                                            +
                                          </span>
                                        </div>
                                      ) : catMeta.type === "range" ? (
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                          <input
                                            type="number"
                                            value={clause.from}
                                            onChange={(e) =>
                                              handleClauseInputChange(
                                                clause.id,
                                                "from",
                                                e.target.value
                                              )
                                            }
                                            placeholder="From"
                                            aria-label="Total Obligation From"
                                            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#2563eb]"
                                          />
                                          <input
                                            type="number"
                                            value={clause.to}
                                            onChange={(e) =>
                                              handleClauseInputChange(
                                                clause.id,
                                                "to",
                                                e.target.value
                                              )
                                            }
                                            placeholder="To"
                                            aria-label="Total Obligation To"
                                            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#2563eb]"
                                          />
                                        </div>
                                      ) : catMeta.type === "dateRange" ? (
                                        <div className="flex items-center gap-2.5">
                                          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 focus-within:border-[#2563eb]">
                                            <span className="whitespace-nowrap text-[11px] text-slate-500">
                                              Starting date
                                            </span>
                                            <input
                                              type="date"
                                              value={clause.from}
                                              onChange={(e) =>
                                                handleClauseInputChange(
                                                  clause.id,
                                                  "from",
                                                  e.target.value
                                                )
                                              }
                                              aria-label="POP Starting date"
                                              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none"
                                            />
                                          </div>
                                          <span className="text-slate-400">-</span>
                                          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 focus-within:border-[#2563eb]">
                                            <span className="whitespace-nowrap text-[11px] text-slate-500">
                                              Ending date
                                            </span>
                                            <input
                                              type="date"
                                              value={clause.to}
                                              onChange={(e) =>
                                                handleClauseInputChange(
                                                  clause.id,
                                                  "to",
                                                  e.target.value
                                                )
                                              }
                                              aria-label="POP Ending date"
                                              className="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none"
                                            />
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="flex min-h-[34px] flex-wrap items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1 focus-within:border-[#2563eb]">
                                          {clause.values.map((val) => (
                                            <span
                                              key={val}
                                              className="inline-flex items-center gap-1 rounded border border-blue-200 bg-[#edf3ff] px-2 py-0.5 text-[11px] font-medium text-[#1d4ed8]"
                                            >
                                              <span>{val}</span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleRemoveClauseValue(
                                                    clause.id,
                                                    val
                                                  )
                                                }
                                                className="cursor-pointer font-bold hover:text-red-600"
                                              >
                                                ×
                                              </button>
                                            </span>
                                          ))}
                                          <input
                                            type="text"
                                            list={`filter-options-${clause.id}`}
                                            value={clause.inputText}
                                            onChange={(e) =>
                                              handleClauseInputChange(
                                                clause.id,
                                                "inputText",
                                                e.target.value
                                              )
                                            }
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter") {
                                                e.preventDefault();
                                                handleAddClauseValue(clause.id);
                                              }
                                            }}
                                            placeholder={
                                              clause.values.length === 0
                                                ? catMeta.placeholder
                                                : ""
                                            }
                                            aria-label={catMeta.label}
                                            className="min-w-[100px] flex-1 bg-transparent py-0.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none"
                                          />
                                          <datalist
                                            id={`filter-options-${clause.id}`}
                                          >
                                            {(
                                              filterValueSuggestions[
                                                clause.categoryKey
                                              ] || []
                                            ).map((opt) => (
                                              <option key={opt} value={opt} />
                                            ))}
                                          </datalist>
                                          <button
                                            type="button"
                                            aria-label={`Add ${catMeta.label} value`}
                                            onClick={() =>
                                              handleAddClauseValue(clause.id)
                                            }
                                            className="cursor-pointer px-1 text-sm font-semibold text-slate-500 hover:text-[#2563eb]"
                                          >
                                            +
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Inline Save Filter Name Form */}
                        {isSavingFilter && (
                          <form
                            onSubmit={handleConfirmSaveFilter}
                            className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                          >
                            <input
                              type="text"
                              value={saveFilterName}
                              onChange={(e) => setSaveFilterName(e.target.value)}
                              placeholder="Enter filter name"
                              className="min-w-[220px] rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-[#2563eb]"
                            />
                            <button
                              type="submit"
                              className="cursor-pointer rounded-md bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsSavingFilter(false);
                                setSaveFilterName("");
                              }}
                              className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </form>
                        )}

                        {/* Filter Footer Buttons */}
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleAddFilterClause()}
                              disabled={unusedFilterCategories.length === 0}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <span>+</span>
                              <span>Add Clause</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setIsSavingFilter(true)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                              <SaveFloppyIcon />
                              <span>Save Filter</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              onClick={handleRestoreDefaultFilters}
                              className="cursor-pointer text-xs font-medium text-slate-600 transition hover:text-slate-900"
                            >
                              Restore Default
                            </button>

                            <button
                              type="button"
                              onClick={handleApplyFilters}
                              className="cursor-pointer rounded-md bg-[#ffd426] px-4 py-1.5 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-amber-400"
                            >
                              Apply Filter
                            </button>
                          </div>
                        </div>
                      </>
                    )}

                    {filterSubTab === "saved" && (
                      <div className="py-6">
                        {savedFilters.length > 0 ? (
                          <div className="space-y-2">
                            {savedFilters.map((sf) => (
                              <div
                                key={sf.id}
                                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-slate-800">
                                  {sf.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFilterClauses(sf.clauses);
                                    setAppliedFilterClauses(sf.clauses);
                                    setFilterSubTab("recommended");
                                    setTaskOrderPage(0);
                                  }}
                                  className="cursor-pointer rounded-md bg-[#ffd426] px-3 py-1 font-semibold text-slate-900 hover:bg-amber-400"
                                >
                                  Load &amp; Apply
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-center text-xs text-slate-500">
                            No saved filters yet. Configure clauses in
                            Recommended and click Save Filter.
                          </p>
                        )}
                      </div>
                    )}

                    {filterSubTab === "shared" && (
                      <div className="py-6 text-center text-xs text-slate-500">
                        No shared filters available.
                      </div>
                    )}
                  </div>
                )}

                {/* Top Showing X to Y of Z entries + Pagination */}
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div>
                    Showing{" "}
                    <strong className="font-semibold text-slate-900">
                      {taskStartEntry.toLocaleString()}
                    </strong>{" "}
                    to{" "}
                    <strong className="font-semibold text-slate-900">
                      {taskEndEntry.toLocaleString()}
                    </strong>{" "}
                    of{" "}
                    <strong className="font-semibold text-slate-900">
                      {filteredAndSortedTaskOrders.length.toLocaleString()}
                    </strong>{" "}
                    entries
                  </div>

                  {taskOrderTotalPages > 0 && (
                    <PaginationControls
                      currentPage={taskOrderPage}
                      totalPages={taskOrderTotalPages}
                      pageNumbers={taskOrderPageNumbers}
                      onPageChange={setTaskOrderPage}
                    />
                  )}
                </div>

                {/* Task Orders Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full min-w-[1400px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-300 bg-[#dce8fc] text-slate-900">
                        {TASK_ORDER_COLUMNS.map((col) => {
                          const isSortable = Boolean(col.sortable);
                          const isActive =
                            isSortable && taskOrderSort.key === col.key;
                          return (
                            <th
                              key={col.key}
                              onClick={
                                isSortable
                                  ? () => handleTaskOrderSort(col.key)
                                  : undefined
                              }
                              className={`whitespace-nowrap px-3.5 py-2.5 font-semibold select-none ${
                                isSortable
                                  ? "cursor-pointer hover:bg-[#cde0fc]"
                                  : ""
                              } ${
                                col.align === "right"
                                  ? "text-right"
                                  : "text-left"
                              }`}
                            >
                              {isSortable ? (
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
                                      ? taskOrderSort.direction === "asc"
                                        ? "↑"
                                        : "↓"
                                      : "↕"}
                                  </span>
                                </span>
                              ) : (
                                col.label
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {paginatedTaskOrders.length > 0 ? (
                        paginatedTaskOrders.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50/80">
                            {TASK_ORDER_COLUMNS.map((col) => {
                              const rawVal = row[col.key];
                              let display = rawVal ?? "--";
                              if (col.type === "currency") {
                                display = formatCurrency(rawVal);
                              } else if (col.type === "date") {
                                display = formatDate(rawVal);
                              }

                              return (
                                <td
                                  key={col.key}
                                  className={`max-w-[200px] truncate px-3.5 py-2.5 ${
                                    col.align === "right"
                                      ? "text-right tabular-nums"
                                      : "text-left"
                                  }`}
                                  title={
                                    display !== "--" ? String(display) : ""
                                  }
                                >
                                  {col.type === "link" && display !== "--" ? (
                                    <span className="text-slate-900 underline decoration-slate-500 underline-offset-2">
                                      {display}
                                    </span>
                                  ) : col.type === "infoLink" &&
                                    display !== "--" ? (
                                    <span className="inline-flex items-center gap-1.5">
                                      <InfoCircleIcon />
                                      <span className="truncate underline decoration-slate-400 underline-offset-2">
                                        {display}
                                      </span>
                                    </span>
                                  ) : (
                                    display
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={TASK_ORDER_COLUMNS.length}
                            className="px-4 py-10 text-center text-slate-500"
                          >
                            No task orders available for this contract yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Bar: Show Entries + Jump To + Pagination */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <span>Show:</span>
                    <select
                      value={taskOrderPageSize}
                      onChange={(e) => {
                        setTaskOrderPageSize(Number(e.target.value));
                        setTaskOrderPage(0);
                      }}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-none focus:border-blue-600"
                    >
                      {[10, 20, 50, 100].map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                    <span>Entries</span>
                  </div>

                  {taskOrderTotalPages > 1 && (
                    <form
                      onSubmit={handleJumpToPage}
                      className="flex items-center gap-1.5"
                    >
                      <span>Jump to:</span>
                      <input
                        type="number"
                        min={1}
                        max={taskOrderTotalPages}
                        value={jumpToPageInput}
                        onChange={(e) => setJumpToPageInput(e.target.value)}
                        className="w-14 rounded border border-slate-300 px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Go ›
                      </button>
                    </form>
                  )}

                  {taskOrderTotalPages > 0 && (
                    <PaginationControls
                      currentPage={taskOrderPage}
                      totalPages={taskOrderTotalPages}
                      pageNumbers={taskOrderPageNumbers}
                      onPageChange={setTaskOrderPage}
                    />
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Subsidiaries / Parent Recipient Modal */}
      {isVendorModalOpen && normalized && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contract-vendor-modal-title"
          onClick={() => setIsVendorModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[520px] max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-3">
              <div className="flex items-center gap-2.5">
                <BuildingBlueModalIcon />
                <h3
                  id="contract-vendor-modal-title"
                  className="text-lg font-semibold text-[#111827]"
                >
                  {normalized.parentRecipientName}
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
            <div className="mx-6 flex items-center gap-6 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setVendorModalTab("summary")}
                className={`cursor-pointer border-b-2 pb-2.5 text-sm font-medium transition ${
                  vendorModalTab === "summary"
                    ? "border-[#2563eb] font-semibold text-[#2563eb]"
                    : "border-transparent text-slate-700 hover:text-slate-900"
                }`}
              >
                Summary
              </button>

              <button
                type="button"
                onClick={() => setVendorModalTab("associated-entities")}
                className={`cursor-pointer border-b-2 pb-2.5 text-sm font-medium transition ${
                  vendorModalTab === "associated-entities"
                    ? "border-[#2563eb] font-semibold text-[#2563eb]"
                    : "border-transparent text-slate-700 hover:text-slate-900"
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
                    { label: "UEI", value: normalized.parentUei || "--" },
                    { label: "CAGE Code", value: normalized.cageCode || "--" },
                    { label: "DUNS", value: normalized.duns },
                    { label: "Location", value: normalized.address },
                    {
                      label: "Business Type(s)",
                      value: normalized.recipientDoingBusinessAsName,
                    },
                    {
                      label: "Last Year Obligation",
                      value: normalized.lastYearObligation,
                    },
                    {
                      label: "Total Transactions",
                      value: normalized.totalTransactions,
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
                    onSubmit={(e) => {
                      e.preventDefault();
                      setAppliedEntityKeyword(entitySearchInput);
                    }}
                    className="mx-auto mb-5 flex max-w-md items-stretch"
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
                      className="cursor-pointer rounded-r-lg bg-[#ffd426] px-5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-amber-400"
                    >
                      Apply
                    </button>
                  </form>

                  {/* Associated Entities Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] table-fixed border-collapse text-left text-xs">
                      <thead>
                        <tr className="bg-[#dce8fc] text-slate-900">
                          <th className="truncate px-3.5 py-2.5 font-semibold" title="Vendor Name">
                            Vendor Name
                          </th>
                          <th className="truncate px-3.5 py-2.5 font-semibold" title="UEI">
                            UEI
                          </th>
                          <th className="truncate px-3.5 py-2.5 font-semibold" title="CAGE Code">
                            CAGE Code
                          </th>
                          <th className="truncate px-3.5 py-2.5 font-semibold" title="DUNS">
                            DUNS
                          </th>
                          <th
                            className="truncate px-3.5 py-2.5 font-semibold"
                            title="Last Full FY Obligations"
                          >
                            Last Full FY Obligations
                          </th>
                          <th
                            className="truncate px-3.5 py-2.5 font-semibold"
                            title="Total Transactions"
                          >
                            Total Transactions
                          </th>
                          <th className="truncate px-3.5 py-2.5 font-semibold" title="Location">
                            Location
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                        {filteredAssociatedEntities.length > 0 ? (
                          filteredAssociatedEntities.map((ent) => (
                            <tr key={ent.id} className="hover:bg-slate-50/80">
                              <td className="truncate px-3.5 py-2.5 font-medium text-slate-900" title={ent.vendorName}>
                                {ent.vendorName}
                              </td>
                              <td className="truncate px-3.5 py-2.5" title={ent.uei}>
                                {ent.uei}
                              </td>
                              <td className="truncate px-3.5 py-2.5" title={ent.cageCode}>
                                {ent.cageCode}
                              </td>
                              <td className="truncate px-3.5 py-2.5" title={ent.duns}>
                                {ent.duns}
                              </td>
                              <td className="truncate px-3.5 py-2.5 tabular-nums">
                                {ent.lastFullFyObligations}
                              </td>
                              <td className="truncate px-3.5 py-2.5 tabular-nums">
                                {ent.totalTransactions}
                              </td>
                              <td className="truncate px-3.5 py-2.5" title={ent.location}>
                                {ent.location}
                              </td>
                            </tr>
                          ))
                        ) : (
                          appliedEntityKeyword.trim() && (
                            <tr>
                              <td
                                colSpan={7}
                                className="py-10 text-center text-xs text-slate-500"
                              >
                                No results were found for &ldquo;
                                {appliedEntityKeyword.trim()}&rdquo;
                              </td>
                            </tr>
                          )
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

/* ---------- Timeline Component ---------- */
function ContractTimeline({ startDate, endDate }) {
  const startObj = startDate
    ? new Date(startDate.includes("T") ? startDate : `${startDate}T00:00:00`)
    : null;
  const endObj = endDate
    ? new Date(endDate.includes("T") ? endDate : `${endDate}T00:00:00`)
    : null;
  const todayObj = new Date();

  const hasValidRange =
    startObj &&
    endObj &&
    !Number.isNaN(startObj.getTime()) &&
    !Number.isNaN(endObj.getTime()) &&
    endObj.getTime() > startObj.getTime();

  const totalMs = hasValidRange ? endObj.getTime() - startObj.getTime() : 1;
  const todayPct = hasValidRange
    ? Math.min(
        96,
        Math.max(4, ((todayObj.getTime() - startObj.getTime()) / totalMs) * 100)
      )
    : 50;

  const milestones = useMemo(() => {
    if (!hasValidRange) return [];
    const startYear = startObj.getFullYear();
    const endYear = endObj.getFullYear();
    const span = endYear - startYear;
    const step = span > 10 ? 5 : span > 4 ? 2 : 1;
    const firstMark = Math.ceil((startYear + 1) / step) * step;

    const marks = [];
    for (let y = firstMark; y <= endYear; y += step) {
      const markMs = new Date(`${y}-01-01T00:00:00`).getTime();
      const pct = ((markMs - startObj.getTime()) / totalMs) * 100;
      if (pct >= 6 && pct <= 96) {
        marks.push({ year: y, pct });
      }
    }
    return marks;
  }, [hasValidRange, startDate, endDate]);

  return (
    <div className="max-w-xl pt-2 pb-4">
      {/* Labels + Flag Stems */}
      <div className="relative h-24">
        {/* Start Date Flag */}
        <div className="absolute bottom-0 left-0 flex flex-col items-start">
          <div className="mb-1 text-[11px] leading-tight text-slate-700">
            <div className="font-medium">Start Date</div>
            <div className="text-[10px] text-slate-500">
              {formatShortDate(startDate)}
            </div>
          </div>
          <div className="relative h-12 w-px bg-slate-300">
            <span className="absolute top-0 left-0 inline-block border-y-[5px] border-l-[9px] border-y-transparent border-l-[#93bbfc]" />
          </div>
        </div>

        {/* Today's Date Flag */}
        <div
          className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${todayPct}%` }}
        >
          <div className="mb-1 -translate-x-4 text-right text-[11px] leading-tight text-slate-700">
            <div className="font-medium whitespace-nowrap">Today&apos;s Date</div>
            <div className="text-[10px] text-slate-500">
              {formatShortDate(todayObj)}
            </div>
          </div>
          <div className="relative h-11 w-px bg-slate-300">
            <span className="absolute top-0 left-0 inline-block border-y-[5px] border-l-[9px] border-y-transparent border-l-[#93bbfc]" />
          </div>
        </div>

        {/* End Date Flag */}
        <div className="absolute right-0 bottom-0 flex flex-col items-end">
          <div className="mb-1 translate-x-full pl-2 text-left text-[11px] leading-tight text-slate-700">
            <div className="font-medium whitespace-nowrap">End Date</div>
            <div className="text-[10px] text-slate-500">
              {formatShortDate(endDate)}
            </div>
          </div>
          <div className="relative h-12 w-px bg-slate-300">
            <span className="absolute top-0 left-0 inline-block border-y-[5px] border-l-[9px] border-y-transparent border-l-[#93bbfc]" />
          </div>
        </div>
      </div>

      {/* Horizontal Blue Track + Milestone Circles */}
      <div className="relative h-1.5 w-full rounded-full bg-[#93bbfc]">
        {milestones.map((m) => (
          <div
            key={m.year}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${m.pct}%` }}
          >
            <div className="h-4 w-4 rounded-full border-2 border-[#93bbfc] bg-white" />
            <div className="mt-1.5 -translate-x-1/4 text-[10px] font-medium text-slate-600">
              {m.year}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Spending Over Time Chart ---------- */
function SpendingOverTimeChart({ series }) {
  const hasData = Array.isArray(series) && series.length > 0;
  const maxSpend = hasData
    ? Math.max(...series.map((s) => s.spend), 1)
    : 1;
  const maxCount = hasData
    ? Math.max(...series.map((s) => s.count), 1)
    : 1;

  const yTicks = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0];
  const xLabels = hasData
    ? series.map((pt) => pt.label)
    : Array.from({ length: 16 }, () => "FYundefined");

  return (
    <div className="max-w-2xl pb-14">
      <div className="mb-2 text-center text-xs font-bold text-slate-700">
        Spending Over Time
      </div>

      <div className="flex items-stretch gap-2">
        {/* Left Y-Axis */}
        <div className="flex w-10 flex-col justify-between py-0.5 text-right text-[10px] text-slate-500 tabular-nums">
          {yTicks.map((t) => (
            <span key={`l-${t}`}>
              {hasData ? formatCompactAxis(t * maxSpend) : t.toFixed(t === 0 ? 0 : 1)}
            </span>
          ))}
        </div>

        {/* Chart Grid, Bars & Aligned X-Axis Labels */}
        <div className="relative flex-1 border-b border-l border-r border-slate-200">
          <div className="flex h-56 flex-col justify-between">
            {yTicks.map((t) => (
              <div
                key={`g-${t}`}
                className="w-full border-t border-slate-100 first:border-slate-200"
              />
            ))}
          </div>

          {hasData && (
            <div className="absolute inset-0 flex items-end justify-around gap-1.5 px-2">
              {series.map((pt, idx) => {
                const barPct = Math.max(
                  2,
                  Math.round((pt.spend / maxSpend) * 100)
                );
                return (
                  <div
                    key={`${pt.label}-${idx}`}
                    className="flex h-full flex-1 flex-col items-center justify-end"
                    title={`${pt.label}: ${formatCurrency(pt.spend)} (${pt.count} contracts)`}
                  >
                    <div
                      className="w-full max-w-[26px] rounded-t bg-[#2563eb] transition-all duration-300"
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* X-Axis Labels strictly bound to chart grid width */}
          <div className="pointer-events-none absolute top-full right-0 left-0 mt-1.5 flex">
            {xLabels.map((label, idx) => (
              <div
                key={`x-${label}-${idx}`}
                className="relative h-12 min-w-0 flex-1"
              >
                <span className="absolute top-0 right-1/2 origin-top-right -rotate-35 whitespace-nowrap text-[10px] text-slate-500">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Y-Axis */}
        <div className="flex items-center gap-1.5">
          <div className="flex h-full flex-col justify-between py-0.5 text-left text-[10px] text-slate-500 tabular-nums">
            {yTicks.map((t) => (
              <span key={`r-${t}`}>
                {hasData
                  ? Math.round(t * maxCount)
                  : t.toFixed(t === 0 ? 0 : 1)}
              </span>
            ))}
          </div>
          <span className="text-[10px] font-medium text-slate-500 [writing-mode:vertical-rl]">
            Contract Count
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Pagination & Icons ---------- */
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

function SaveFloppyIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 4v5h7V4M8 21v-6h8v6" />
    </svg>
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

function ContractOverviewIcon() {
  return (
    <svg className="h-4 w-4 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path strokeLinecap="round" d="M12 11v5m0-8h.01" />
    </svg>
  );
}

function TaskOrdersIcon() {
  return (
    <svg className="h-4 w-4 shrink-0 text-slate-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4m-5-17h10v5a5 5 0 0 1-10 0V4Zm-3 2h3v3a3 3 0 0 1-3-3Zm16 0h-3v3a3 3 0 0 0 3-3Z" />
    </svg>
  );
}

function CalendarSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path strokeLinecap="round" d="M8 2v4m8-4v4M3 10h18" />
    </svg>
  );
}

function UsersSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="9" cy="8" r="3" />
      <path strokeLinecap="round" d="M3 19c.7-2.2 2.8-3.5 6-3.5s5.3 1.3 6 3.5m1-11a2.5 2.5 0 0 1 0 5m2 6c-.4-1.5-1.5-2.5-3-3" />
    </svg>
  );
}

function SolicitationSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <rect x="4" y="4" width="14" height="16" rx="2" />
      <path strokeLinecap="round" d="M8 9h6m-6 4h4" />
    </svg>
  );
}

function BuildingSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M5 21V7l7-4 7 4v14M9 11h2m2 0h2M9 15h2m2 0h2" />
    </svg>
  );
}

function LocationPinIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2" />
    </svg>
  );
}

function ExternalBoxIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 4h6m0 0v6m0-6L10 14M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function BuildingBlueModalIcon() {
  return (
    <svg className="h-5 w-5 shrink-0 text-[#2563eb]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M5 21V7l7-4 7 4v14M9 11h2m2 0h2M9 15h2m2 0h2" />
    </svg>
  );
}

function SearchSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function FilterSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
    </svg>
  );
}

function ExportSmallIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M12 10v8m0 0-3-3m3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 16.5A4.5 4.5 0 0 0 17.5 8h-.6A6 6 0 1 0 5 14.5" strokeLinecap="round" />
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
    <svg className="h-3.5 w-3.5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
    </svg>
  );
}

function BadgeSealIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-[#1d4ed8]">
      <path d="M12 2.5 14.8 4l3.2-.2 1.4 2.9 2.6 1.8-.5 3.1.5 3.1-2.6 1.8-1.4 2.9-3.2-.2L12 21.5 9.2 20l-3.2.2-1.4-2.9L2 15.5l.5-3.1L2 9.3l2.6-1.8L6 4.6l3.2.2L12 2.5Z" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}