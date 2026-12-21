import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { fetchVehicleDetail } from "../api/marketIntelApi";

const OVERVIEW_SECTIONS = [
  { id: "key-details", label: "Key Details" },
  { id: "spend-by-agencies", label: "Spend by Agencies" },
  { id: "classifications", label: "Classifications" },
];

const SECONDARY_TABS = [
  { id: "prime-awardees", label: "Prime Awardees" },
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
    key: "vehicleKey",
    label: "Vehicle",
    type: "multi",
    placeholder: "Select vehicle",
    locked: true,
  },
  {
    key: "contractNumber",
    label: "Contracts",
    type: "multi",
    placeholder: "Select contract",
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

const PRIME_AWARDEE_COLUMNS = [
  { key: "vehicleKey", label: "Vehicle", type: "link", sortable: true },
  { key: "contractNumber", label: "Contract #", type: "link", sortable: true },
  { key: "contractTitle", label: "Contract Title", type: "link", sortable: true },
  {
    key: "totalObligation",
    label: "Total Obligation",
    type: "currency",
    align: "right",
    sortable: true,
  },
  { key: "recipientName", label: "Recipient", type: "infoLink" },
  { key: "parentRecipientName", label: "Parent Recipient", type: "infoLink" },
  { key: "awardingAgencyName", label: "Awarding Agency", type: "infoLink" },
  { key: "fundingAgencyName", label: "Funding Agency", type: "infoLink" },
  { key: "naics", label: "NAICS", type: "infoLink" },
  { key: "psc", label: "PSC" },
  { key: "dateSigned", label: "Date Signed", type: "date" },
  { key: "startDate", label: "Start Date", type: "date" },
  { key: "endDate", label: "End Date", type: "date" },
  { key: "solicitationNumber", label: "Solicitation" },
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

const AGENCY_SPEND_SCALE_MAX = 10_000_000; // $10.0M baseline scale

function createDefaultFilterClauses(vehicleKey = "") {
  const vehicleCat = FILTER_CATEGORIES[0];
  return [
    {
      id: `${vehicleCat.key}-0`,
      categoryKey: vehicleCat.key,
      enabled: true,
      locked: true,
      values: vehicleKey ? [vehicleKey] : [],
      inputText: "",
      from: "",
      to: "",
    },
  ];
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

function formatCurrencyExact(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(Number(value))
  ) {
    return "$0.00";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function formatMillions(value) {
  const num = Number(value);
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    Number.isNaN(num)
  ) {
    return "$0.0M";
  }
  const millions = num / 1_000_000;
  return `$${millions.toFixed(1)}M`;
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

function parseClassificationItems(rawInput) {
  if (!rawInput) return [];

  const list = Array.isArray(rawInput) ? rawInput : [rawInput];
  return list
    .map((item) => {
      if (!item) return null;
      if (typeof item === "object") {
        const code =
          item.code ||
          item.naicsCode ||
          item.pscCode ||
          item.setAsideCode ||
          item.id ||
          "";
        const description =
          item.description ||
          item.naicsDescription ||
          item.pscDescription ||
          item.setAsideDescription ||
          item.name ||
          item.label ||
          "";
        if (!code && !description) return null;
        return {
          code: String(code).trim(),
          description: String(description).trim(),
        };
      }

      const str = String(item).trim();
      if (!str || str === "--") return null;

      const dashIdx = str.indexOf(" - ");
      if (dashIdx !== -1) {
        return {
          code: str.slice(0, dashIdx).trim(),
          description: str.slice(dashIdx + 3).trim(),
        };
      }

      return { code: str, description: "" };
    })
    .filter(Boolean);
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

function applyRecordsFilterClauses(list, clauses) {
  if (!Array.isArray(clauses)) return list;
  let result = [...list];

  clauses.forEach((clause) => {
    if (!clause.enabled || clause.locked) return;

    if (
      clause.categoryKey === "contractNumber" ||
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
        result = result.filter((row) => {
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
        result = result.filter(
          (row) =>
            row.totalObligation !== null &&
            Number(row.totalObligation) >= minVal
        );
      }
      if (maxVal !== null) {
        result = result.filter(
          (row) =>
            row.totalObligation !== null &&
            Number(row.totalObligation) <= maxVal
        );
      }
    } else if (clause.categoryKey === "startDate") {
      const fromDate = normalizeIsoDateOnly(clause.from);
      const toDate = normalizeIsoDateOnly(clause.to);

      if (fromDate) {
        result = result.filter((row) => {
          const rowDate = normalizeIsoDateOnly(row.startDate);
          return rowDate && rowDate >= fromDate;
        });
      }
      if (toDate) {
        result = result.filter((row) => {
          const rowDate = normalizeIsoDateOnly(row.startDate);
          return rowDate && rowDate <= toDate;
        });
      }
    }
  });

  return result;
}

function sortRecords(list, columns, sortState) {
  const isSortableKey = columns.some(
    (col) => col.key === sortState.key && col.sortable
  );
  if (!sortState.key || !isSortableKey) return list;

  const { key, direction } = sortState;
  return [...list].sort((a, b) => {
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

export default function VehicleDetailPage() {
  const {
    contractKey: routeContractKey,
    vehicleKey: routeVehicleKey,
    id: routeId,
  } = useParams();
  const contractKey = routeContractKey || routeVehicleKey || routeId;
  const navigate = useNavigate();
  const location = useLocation();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [activeSection, setActiveSection] = useState("key-details");

  // Prime Awardees tab state
  const [primeMode, setPrimeMode] = useState("keyword");
  const [primeMatchType, setPrimeMatchType] = useState("contains");
  const [primeSearchInput, setPrimeSearchInput] = useState("");
  const [appliedPrimeKeyword, setAppliedPrimeKeyword] = useState("");
  const [appliedPrimeMatchType, setAppliedPrimeMatchType] =
    useState("contains");
  const [primeFilterSubTab, setPrimeFilterSubTab] = useState("recommended");
  const [primeFilterClauses, setPrimeFilterClauses] = useState(() =>
    createDefaultFilterClauses(contractKey)
  );
  const [appliedPrimeFilterClauses, setAppliedPrimeFilterClauses] =
    useState(null);
  const [primeSavedFilters, setPrimeSavedFilters] = useState([]);
  const [isSavingPrimeFilter, setIsSavingPrimeFilter] = useState(false);
  const [savePrimeFilterName, setSavePrimeFilterName] = useState("");
  const [primeSort, setPrimeSort] = useState({
    key: "totalObligation",
    direction: "asc",
  });
  const [primePage, setPrimePage] = useState(0);
  const [primePageSize, setPrimePageSize] = useState(20);
  const [primeJumpInput, setPrimeJumpInput] = useState("");

  // Task Orders tab state
  const [taskOrderMode, setTaskOrderMode] = useState("keyword");
  const [taskMatchType, setTaskMatchType] = useState("contains");
  const [taskSearchInput, setTaskSearchInput] = useState("");
  const [appliedTaskKeyword, setAppliedTaskKeyword] = useState("");
  const [appliedTaskMatchType, setAppliedTaskMatchType] = useState("contains");

  // Task Orders Filter Builder state (only Vehicle category open & locked by default)
  const [filterSubTab, setFilterSubTab] = useState("recommended");
  const [filterClauses, setFilterClauses] = useState(() =>
    createDefaultFilterClauses(contractKey)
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
    if (!contractKey) {
      setError("Contract Key is required");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setActiveTab("overview");
    setActiveSection("key-details");

    setPrimeMode("keyword");
    setPrimeSearchInput("");
    setAppliedPrimeKeyword("");
    setPrimePage(0);
    setPrimeFilterClauses(createDefaultFilterClauses(contractKey));
    setAppliedPrimeFilterClauses(null);

    setTaskOrderMode("keyword");
    setTaskSearchInput("");
    setAppliedTaskKeyword("");
    setTaskOrderPage(0);
    setFilterClauses(createDefaultFilterClauses(contractKey));
    setAppliedFilterClauses(null);

    fetchVehicleDetail(contractKey, controller.signal)
      .then((data) => {
        setVehicle(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load vehicle details.");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [contractKey]);

  useEffect(() => {
    if (!vehicle || activeTab !== "overview") return;

    const handleScroll = () => {
      for (let i = OVERVIEW_SECTIONS.length - 1; i >= 0; i--) {
        const section = document.getElementById(OVERVIEW_SECTIONS[i].id);
        if (section && section.getBoundingClientRect().top <= 190) {
          setActiveSection(OVERVIEW_SECTIONS[i].id);
          break;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [vehicle, activeTab]);

  const normalized = useMemo(() => {
    if (!vehicle) return null;

    const key = vehicle.contractKey || vehicle.vehicleKey || contractKey;
    const acronymTitle =
      vehicle.contractAcronym ||
      vehicle.vehicleTitle ||
      vehicle.title ||
      `Contract Acronym # (${key})`;

    const subtitle =
      vehicle.contractSubtitle || vehicle.subtitle || `(${key})`;

    const rawStatus =
      vehicle.status ||
      (typeof vehicle.active === "boolean"
        ? vehicle.active
          ? "Active"
          : "Inactive"
        : "Active");
    const isActiveStatus = String(rawStatus).toLowerCase() === "active";

    const vehicleType =
      vehicle.vehicleType || vehicle.contractType || `(${key})`;

    const totalAwards =
      vehicle.totalAwards ??
      vehicle.awardsCount ??
      vehicle.awardCount ??
      vehicle.contractCount ??
      (Array.isArray(vehicle.awards) ? vehicle.awards.length : 0);

    const totalContracts =
      vehicle.totalContracts ??
      vehicle.awardeesCount ??
      vehicle.primeAwardeesCount ??
      vehicle.totalAwardees ??
      vehicle.vendorCount ??
      (Array.isArray(vehicle.primeAwardees) ? vehicle.primeAwardees.length : 0);

    const ceilingAmount =
      vehicle.ceilingAmount ??
      vehicle.totalCeilingAmount ??
      vehicle.potentialAwardAmount ??
      0;

    const obligatedTillDate =
      vehicle.obligatedTillDate ??
      vehicle.totalObligation ??
      vehicle.obligatedAmount ??
      0;

    const issueDate =
      vehicle.issueDate || vehicle.startDate || vehicle.effectiveDate || "";

    const basePeriodEndDate =
      vehicle.basePeriodEndDate ||
      vehicle.endDate ||
      vehicle.expirationDate ||
      "";

    // Normalize Spend by Agencies list
    const rawAgencyList =
      vehicle.spendByAgencies ||
      vehicle.agencySpend ||
      vehicle.agencies ||
      [];

    let agencies = [];
    if (Array.isArray(rawAgencyList) && rawAgencyList.length > 0) {
      agencies = rawAgencyList.map((ag, idx) => ({
        id: ag.id ?? idx,
        name:
          ag.agencyName ||
          ag.awardingAgencyName ||
          ag.fundingAgencyName ||
          ag.name ||
          "--",
        amount: Number(
          ag.obligatedAmount ?? ag.totalObligation ?? ag.amount ?? ag.spend ?? 0
        ),
      }));
    } else if (vehicle.awardingAgencyName || vehicle.fundingAgencyName) {
      agencies = [
        {
          id: 0,
          name: vehicle.awardingAgencyName || vehicle.fundingAgencyName,
          amount: Number(obligatedTillDate) || 0,
        },
      ];
    }

    const maxAgencySpend = agencies.reduce(
      (max, item) => (item.amount > max ? item.amount : max),
      0
    );

    // Normalize Classifications (NAICS, PSC, Set Aside)
    const naicsItems = parseClassificationItems(
      vehicle.naicsList || vehicle.naicsCodes || vehicle.naics
    );
    const pscItems = parseClassificationItems(
      vehicle.pscList || vehicle.pscCodes || vehicle.psc
    );
    const setAsideItems = parseClassificationItems(
      vehicle.setAsideList ||
        vehicle.setAsides ||
        vehicle.setAside ||
        vehicle.typeOfSetAside
    );

    // Normalize Prime Awardees list
    const rawPrimeAwardees =
      vehicle.primeAwardees ||
      vehicle.primeAwardeeList ||
      vehicle.primeContracts ||
      vehicle.awardees ||
      vehicle.contracts ||
      [];

    const primeAwardees = Array.isArray(rawPrimeAwardees)
      ? rawPrimeAwardees.map((pa, idx) => ({
          id: pa.id ?? pa.contractNumber ?? pa.awardId ?? idx,
          vehicleKey: pa.vehicleKey || pa.vehicle || key || "--",
          contractNumber:
            pa.contractNumber || pa.piid || pa.awardId || "--",
          contractTitle:
            pa.contractTitle ||
            pa.title ||
            pa.awardTitle ||
            pa.description ||
            "--",
          totalObligation:
            pa.totalObligation ?? pa.obligatedAmount ?? pa.amount ?? 0,
          recipientName:
            pa.recipientName || pa.vendorName || vehicle.recipientName || "--",
          parentRecipientName:
            pa.parentRecipientName ||
            pa.parentRecipient ||
            pa.recipientName ||
            "--",
          recipientUei: pa.recipientUei || pa.uei || "",
          awardId: pa.awardId || pa.piid || pa.contractNumber || "",
          awardingAgencyName:
            pa.awardingAgencyName ||
            pa.awardingAgency ||
            vehicle.awardingAgencyName ||
            "--",
          fundingAgencyName:
            pa.fundingAgencyName ||
            pa.fundingAgency ||
            vehicle.fundingAgencyName ||
            "--",
          naics:
            pa.naics ||
            pa.naicsDescription ||
            naicsItems[0]?.code ||
            "--",
          psc: pa.psc || pa.pscDescription || pscItems[0]?.code || "--",
          dateSigned: pa.dateSigned || pa.actionDate || "",
          startDate: pa.startDate || issueDate || "",
          endDate: pa.endDate || basePeriodEndDate || "",
          solicitationNumber:
            pa.solicitationNumber ||
            pa.solicitation ||
            pa.solicitationIdentifier ||
            vehicle.solicitationNumber ||
            "--",
        }))
      : [];

    // Normalize Task Orders list
    const rawTaskOrders =
      vehicle.taskOrders ||
      vehicle.taskOrderList ||
      vehicle.orders ||
      vehicle.awards ||
      vehicle.childAwards ||
      [];

    const taskOrders = Array.isArray(rawTaskOrders)
      ? rawTaskOrders.map((to, idx) => ({
          id: to.id ?? to.awardId ?? idx,
          vehicleKey: to.vehicleKey || to.vehicle || key || "--",
          contractNumber: to.contractNumber || vehicle.contractNumber || "--",
          awardId: to.awardId || to.taskOrderNumber || to.piid || "--",
          totalObligation:
            to.totalObligation ?? to.obligatedAmount ?? to.amount ?? null,
          parentRecipientName: to.parentRecipientName || "--",
          recipientName:
            to.recipientName || to.vendorName || vehicle.recipientName || "--",
          recipientUei: to.recipientUei || to.uei || "",
          awardingAgencyName:
            to.awardingAgencyName || vehicle.awardingAgencyName || "--",
          fundingAgencyName:
            to.fundingAgencyName || vehicle.fundingAgencyName || "--",
          naics:
            to.naics ||
            to.naicsDescription ||
            naicsItems[0]?.code ||
            "--",
          psc: to.psc || to.pscDescription || pscItems[0]?.code || "--",
          subawardCount: to.subawardCount ?? 0,
          dateSigned: to.dateSigned || to.actionDate || "",
          startDate: to.startDate || "",
          endDate: to.endDate || "",
        }))
      : [];

    return {
      contractKey: key,
      acronymTitle,
      subtitle,
      statusLabel: rawStatus,
      isActiveStatus,
      vehicleType,
      totalAwards,
      totalContracts,
      ceilingAmount,
      obligatedTillDate,
      issueDate,
      basePeriodEndDate,
      agencies,
      maxAgencySpend,
      naicsItems,
      pscItems,
      setAsideItems,
      primeAwardees,
      taskOrders,
    };
  }, [vehicle, contractKey]);

  // Suggestions per filter category derived from prime awardees & task orders
  const primeFilterSuggestions = useMemo(() => {
    if (!normalized) return {};
    const collectUnique = (selector) =>
      Array.from(
        new Set(
          normalized.primeAwardees
            .map(selector)
            .map((v) => (v != null ? String(v).trim() : ""))
            .filter((v) => v && v !== "--")
        )
      );

    return {
      contractNumber: collectUnique((r) => r.contractNumber),
      awardId: collectUnique((r) => r.awardId),
      naics: collectUnique((r) => r.naics),
      psc: collectUnique((r) => r.psc),
      recipientUei: collectUnique((r) => r.recipientUei),
    };
  }, [normalized]);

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
      contractNumber: collectUnique((r) => r.contractNumber),
      awardId: collectUnique((r) => r.awardId),
      naics: collectUnique((r) => r.naics),
      psc: collectUnique((r) => r.psc),
      recipientUei: collectUnique((r) => r.recipientUei),
    };
  }, [normalized]);

  // Prime Awardees filtering, sorting & pagination
  const filteredAndSortedPrimeAwardees = useMemo(() => {
    if (!normalized) return [];
    let list = [...normalized.primeAwardees];

    if (primeMode === "keyword" && appliedPrimeKeyword.trim()) {
      const kw = appliedPrimeKeyword.trim();
      list = list.filter((row) =>
        [
          row.vehicleKey,
          row.contractNumber,
          row.contractTitle,
          row.recipientName,
          row.parentRecipientName,
          row.awardingAgencyName,
          row.fundingAgencyName,
          row.naics,
          row.psc,
          row.solicitationNumber,
        ].some((val) => matchesKeyword(val, kw, appliedPrimeMatchType))
      );
    }

    if (primeMode === "filter" && Array.isArray(appliedPrimeFilterClauses)) {
      list = applyRecordsFilterClauses(list, appliedPrimeFilterClauses);
    }

    return sortRecords(list, PRIME_AWARDEE_COLUMNS, primeSort);
  }, [
    normalized,
    primeMode,
    appliedPrimeKeyword,
    appliedPrimeMatchType,
    appliedPrimeFilterClauses,
    primeSort,
  ]);

  const primeTotalPages = Math.ceil(
    filteredAndSortedPrimeAwardees.length / primePageSize
  );

  const paginatedPrimeAwardees = useMemo(() => {
    const start = primePage * primePageSize;
    return filteredAndSortedPrimeAwardees.slice(start, start + primePageSize);
  }, [filteredAndSortedPrimeAwardees, primePage, primePageSize]);

  const primePageNumbers = useMemo(
    () => buildPageNumbers(primePage, primeTotalPages),
    [primePage, primeTotalPages]
  );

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
      list = applyRecordsFilterClauses(list, appliedFilterClauses);
    }

    return sortRecords(list, TASK_ORDER_COLUMNS, taskOrderSort);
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

  const goToVehiclesList = () => {
    navigate({ pathname: "..", search: location.search }, { relative: "path" });
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      goToVehiclesList();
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

  // Prime Awardees handlers
  const handlePrimeSort = (key) => {
    const targetCol = PRIME_AWARDEE_COLUMNS.find((col) => col.key === key);
    if (!targetCol?.sortable) return;
    setPrimePage(0);
    setPrimeSort((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key, direction: "asc" }
    );
  };

  const handleApplyPrimeSearch = (e) => {
    e.preventDefault();
    setPrimePage(0);
    setAppliedPrimeKeyword(primeSearchInput);
    setAppliedPrimeMatchType(primeMatchType);
  };

  const primeUnusedCategories = useMemo(() => {
    const usedKeys = new Set(primeFilterClauses.map((c) => c.categoryKey));
    return FILTER_CATEGORIES.filter(
      (cat) => !cat.locked && !usedKeys.has(cat.key)
    );
  }, [primeFilterClauses]);

  const handleAddPrimeFilterClause = (afterIndex = null) => {
    const nextCat = primeUnusedCategories[0];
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

    setPrimeFilterClauses((prev) => {
      if (typeof afterIndex === "number") {
        const next = [...prev];
        next.splice(afterIndex + 1, 0, newClause);
        return next;
      }
      return [...prev, newClause];
    });
  };

  const handleApplyPrimeFilters = () => {
    const committed = primeFilterClauses.map((c) => {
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
    setPrimeFilterClauses(committed);
    setAppliedPrimeFilterClauses(committed);
    setPrimePage(0);
  };

  const handleRestoreDefaultPrimeFilters = () => {
    setPrimeFilterClauses(
      createDefaultFilterClauses(normalized?.contractKey || contractKey)
    );
    setAppliedPrimeFilterClauses(null);
    setPrimePage(0);
  };

  const handleConfirmSavePrimeFilter = (e) => {
    e.preventDefault();
    const label = savePrimeFilterName.trim();
    if (!label) return;
    setPrimeSavedFilters((prev) => [
      ...prev,
      {
        id: `prime-saved-${Date.now()}`,
        name: label,
        clauses: primeFilterClauses.map((c) => ({
          ...c,
          values: [...c.values],
        })),
      },
    ]);
    setSavePrimeFilterName("");
    setIsSavingPrimeFilter(false);
  };

  const handlePrimeJumpToPage = (e) => {
    e.preventDefault();
    const target = Number(primeJumpInput);
    if (!Number.isNaN(target) && target >= 1 && target <= primeTotalPages) {
      setPrimePage(target - 1);
      setPrimeJumpInput("");
    }
  };

  const handleExportPrimeAwardeesCsv = () => {
    if (filteredAndSortedPrimeAwardees.length === 0) return;
    const headers = PRIME_AWARDEE_COLUMNS.map((c) => `"${c.label}"`).join(",");
    const rows = filteredAndSortedPrimeAwardees.map((row) =>
      PRIME_AWARDEE_COLUMNS.map(
        (c) => `"${String(row[c.key] ?? "").replace(/"/g, '""')}"`
      ).join(",")
    );
    const blob = new Blob([[headers, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${normalized?.contractKey || contractKey}-prime-awardees.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Task Orders handlers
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
      normalized?.contractKey || contractKey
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
    link.download = `${normalized?.contractKey || contractKey}-task-orders.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isOverviewActive = activeTab === "overview";

  const primeStartEntry =
    filteredAndSortedPrimeAwardees.length === 0
      ? 0
      : primePage * primePageSize + 1;
  const primeEndEntry = Math.min(
    (primePage + 1) * primePageSize,
    filteredAndSortedPrimeAwardees.length
  );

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
          {/* Vehicle Overview Trigger */}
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
              <VehicleOverviewIcon />
              <span>Vehicle Overview</span>
            </span>
            <span className="text-sm font-bold leading-none">
              {isOverviewActive ? "⌄" : "›"}
            </span>
          </button>

          <span className="mt-2.5 self-start rounded-full border border-slate-200/80 bg-[#eef4fc] px-3 py-1 text-[11px] font-medium text-slate-600">
            On the same page
          </span>

          {/* Overview Sub-Sections */}
          <nav
            className="mt-2 flex flex-col gap-1 pl-3"
            aria-label="Vehicle sections"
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
              <span>Add to Lead Workspace</span>
              <BadgeSealIcon />
            </button>
          </div>
        </aside>
      </div>

      {/* Main Content Area (min-w-0 prevents wide tables from stretching beyond viewport) */}
      <main className="min-w-0 max-w-[1440px] flex-1 px-6 pb-16 lg:px-9">
        {/* Sticky Top Breadcrumb + Vehicle Title Header */}
        <div className="sticky top-0 z-20 -mx-6 mb-5 border-b border-slate-100/80 bg-white/95 px-6 pt-4 pb-3.5 backdrop-blur-xs lg:-mx-9 lg:px-9">
          <div className="mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToVehiclesList}
                className="cursor-pointer text-slate-500 hover:text-blue-700 hover:underline"
              >
                Vehicles
              </button>
              <span className="text-slate-400">›</span>
              <span className="font-semibold text-slate-900">
                Vehicle Details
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
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-[26px] font-bold tracking-tight text-[#111827] sm:text-[28px]">
                  {normalized.acronymTitle}
                </h1>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      normalized.isActiveStatus
                        ? "bg-[#0ea5e9]"
                        : "bg-slate-400"
                    }`}
                  />
                  {normalized.statusLabel}
                </span>
              </div>

              {normalized.subtitle && (
                <p className="mt-1 text-xs text-slate-600 sm:text-[13px]">
                  {normalized.subtitle}
                </p>
              )}
            </header>
          )}
        </div>

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-2xs">
            Loading vehicle details...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && normalized && (
          <>
            {/* Shared Top Key Details Row (Vehicle Type, Awards, Amount, Dates) */}
            <section
              id="key-details"
              className="mb-8 grid scroll-mt-36 grid-cols-1 gap-6 border-b border-slate-100 pb-6 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <VehicleTypeIcon />
                  <span>Vehicle Type</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800">
                  {normalized.vehicleType}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <AwardsSmallIcon />
                  <span>Awards</span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700">
                  <div>Counts: {normalized.totalAwards}</div>
                  <div>Awardees: {normalized.totalContracts}</div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <DollarCircleIcon />
                  <span>Amount</span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700 tabular-nums">
                  <div>
                    Ceiling Amount:{" "}
                    {formatCurrencyExact(normalized.ceilingAmount)}
                  </div>
                  <div>
                    Obligated Till Date:{" "}
                    {formatCurrencyExact(normalized.obligatedTillDate)}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#2563eb] uppercase">
                  <DollarCircleIcon />
                  <span>Dates</span>
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#2563eb] text-[9px] font-semibold text-[#2563eb]">
                    i
                  </span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-700">
                  <div>Issue Date: {formatDate(normalized.issueDate)}</div>
                  <div>
                    Base Period End Date:{" "}
                    {formatDate(normalized.basePeriodEndDate)}
                  </div>
                </div>
              </div>
            </section>

            {/* Tab 1: Vehicle Overview Body */}
            {isOverviewActive && (
              <>
                {/* Spend by Agencies (scaled out of $10.0M) */}
                <section id="spend-by-agencies" className="mb-8 scroll-mt-36">
                  <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                    Spend by Agencies
                  </h2>

                  <div className="rounded-2xl border border-slate-200/90 bg-white px-7 py-8 shadow-[0_3px_12px_rgba(15,23,42,0.05)]">
                    {normalized.agencies.length > 0 ? (
                      <div className="space-y-5">
                        {normalized.agencies.map((agency) => {
                          const scaleDenominator = Math.max(
                            AGENCY_SPEND_SCALE_MAX,
                            normalized.maxAgencySpend
                          );
                          const rawPct =
                            scaleDenominator > 0
                              ? (agency.amount / scaleDenominator) * 100
                              : 0;
                          const widthPct =
                            agency.amount > 0
                              ? Math.min(
                                  100,
                                  Math.max(1, Number(rawPct.toFixed(2)))
                                )
                              : 0;

                          return (
                            <div
                              key={agency.id}
                              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
                            >
                              <div
                                className="w-full shrink-0 truncate text-xs font-medium text-slate-700 sm:w-44"
                                title={agency.name}
                              >
                                {agency.name}
                              </div>

                              <div
                                className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                                title={`${formatMillions(agency.amount)} of $10.0M`}
                              >
                                <div
                                  className="h-full rounded-full bg-[#2563eb] transition-all duration-300"
                                  style={{
                                    width:
                                      widthPct > 0 ? `${widthPct}%` : "2px",
                                  }}
                                />
                              </div>

                              <div className="w-16 shrink-0 text-right text-xs font-medium text-slate-700 tabular-nums">
                                {formatMillions(agency.amount)}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        No agency spend data available.
                      </div>
                    )}
                  </div>
                </section>

                {/* Classifications */}
                <section id="classifications" className="scroll-mt-36">
                  <h2 className="mb-4 text-lg font-bold text-[#111827]">
                    Classifications
                  </h2>

                  <div className="space-y-6">
                    {/* NAICS */}
                    <ClassificationGroup
                      title="NAICS"
                      items={normalized.naicsItems}
                    />

                    {/* PSC */}
                    <ClassificationGroup
                      title="PSC"
                      items={normalized.pscItems}
                    />

                    {/* Set Aside */}
                    <ClassificationGroup
                      title="Set Aside"
                      items={normalized.setAsideItems}
                    />
                  </div>
                </section>
              </>
            )}

            {/* Tab: Prime Awardees */}
            {activeTab === "prime-awardees" && (
              <section className="mt-1">
                {/* Header + Keyword/Filter Toggle + Export */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <h2 className="text-xl font-bold text-[#111827]">
                      Prime Awardees
                    </h2>

                    <div className="inline-flex rounded-lg border border-slate-300 bg-white shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setPrimeMode("keyword")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-l-lg px-3.5 py-1.5 text-xs font-medium transition ${
                          primeMode === "keyword"
                            ? "border border-[#2f63e8] bg-[#edf3ff] text-[#1d4ed8]"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <SearchSmallIcon />
                        <span>Keyword</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrimeMode("filter")}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-r-lg px-3.5 py-1.5 text-xs font-medium transition ${
                          primeMode === "filter"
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
                    onClick={handleExportPrimeAwardeesCsv}
                    disabled={filteredAndSortedPrimeAwardees.length === 0}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ExportSmallIcon />
                    <span>Export</span>
                  </button>
                </div>

                {/* Mode A: Keyword Search Bar */}
                {primeMode === "keyword" && (
                  <form
                    onSubmit={handleApplyPrimeSearch}
                    className="mx-auto mb-5 flex max-w-3xl items-stretch rounded-lg border border-slate-300 bg-white focus-within:border-[#2f63e8]"
                  >
                    <select
                      value={primeMatchType}
                      onChange={(e) => setPrimeMatchType(e.target.value)}
                      aria-label="Prime awardee match type"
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
                      value={primeSearchInput}
                      onChange={(e) => setPrimeSearchInput(e.target.value)}
                      placeholder="Type Vehicle, Contract, Recipient, Parent Recipient, Awarding Agency Name , Funding Agency Name, Contract Title"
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
                {primeMode === "filter" && (
                  <FilterBuilderPanel
                    activeSubTab={primeFilterSubTab}
                    onSelectSubTab={setPrimeFilterSubTab}
                    filterClauses={primeFilterClauses}
                    unusedFilterCategories={primeUnusedCategories}
                    filterValueSuggestions={primeFilterSuggestions}
                    savedFilters={primeSavedFilters}
                    isSavingFilter={isSavingPrimeFilter}
                    saveFilterName={savePrimeFilterName}
                    onChangeSaveFilterName={setSavePrimeFilterName}
                    onStartSavingFilter={() => setIsSavingPrimeFilter(true)}
                    onCancelSavingFilter={() => {
                      setIsSavingPrimeFilter(false);
                      setSavePrimeFilterName("");
                    }}
                    onConfirmSaveFilter={handleConfirmSavePrimeFilter}
                    onAddFilterClause={handleAddPrimeFilterClause}
                    onDeleteFilterClause={(clauseId) =>
                      setPrimeFilterClauses((prev) =>
                        prev.filter((c) => c.id !== clauseId || c.locked)
                      )
                    }
                    onToggleFilterClause={(clauseId) =>
                      setPrimeFilterClauses((prev) =>
                        prev.map((c) =>
                          c.id === clauseId && !c.locked
                            ? { ...c, enabled: !c.enabled }
                            : c
                        )
                      )
                    }
                    onChangeClauseCategory={(clauseId, newCategoryKey) =>
                      setPrimeFilterClauses((prev) =>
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
                      )
                    }
                    onClauseInputChange={(clauseId, field, value) =>
                      setPrimeFilterClauses((prev) =>
                        prev.map((c) =>
                          c.id === clauseId ? { ...c, [field]: value } : c
                        )
                      )
                    }
                    onAddClauseValue={(clauseId) =>
                      setPrimeFilterClauses((prev) =>
                        prev.map((c) => {
                          if (c.id !== clauseId) return c;
                          const val = c.inputText.trim();
                          if (!val) return c;
                          const exists = c.values.some(
                            (existing) =>
                              existing.toLowerCase() === val.toLowerCase()
                          );
                          return {
                            ...c,
                            values: exists ? c.values : [...c.values, val],
                            inputText: "",
                          };
                        })
                      )
                    }
                    onRemoveClauseValue={(clauseId, valueToRemove) =>
                      setPrimeFilterClauses((prev) =>
                        prev.map((c) =>
                          c.id === clauseId && !c.locked
                            ? {
                                ...c,
                                values: c.values.filter(
                                  (v) => v !== valueToRemove
                                ),
                              }
                            : c
                        )
                      )
                    }
                    onRestoreDefault={handleRestoreDefaultPrimeFilters}
                    onApplyFilters={handleApplyPrimeFilters}
                    onLoadSavedFilter={(clauses) => {
                      setPrimeFilterClauses(clauses);
                      setAppliedPrimeFilterClauses(clauses);
                      setPrimeFilterSubTab("recommended");
                      setPrimePage(0);
                    }}
                  />
                )}

                {/* Top Showing X to Y of Z entries + Pagination */}
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div>
                    Showing{" "}
                    <strong className="font-semibold text-slate-900">
                      {primeStartEntry.toLocaleString()}
                    </strong>{" "}
                    to{" "}
                    <strong className="font-semibold text-slate-900">
                      {primeEndEntry.toLocaleString()}
                    </strong>{" "}
                    of{" "}
                    <strong className="font-semibold text-slate-900">
                      {filteredAndSortedPrimeAwardees.length.toLocaleString()}
                    </strong>{" "}
                    entries
                  </div>

                  {primeTotalPages > 0 && (
                    <PaginationControls
                      currentPage={primePage}
                      totalPages={primeTotalPages}
                      pageNumbers={primePageNumbers}
                      onPageChange={setPrimePage}
                    />
                  )}
                </div>

                {/* Prime Awardees Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                  <table className="w-full min-w-[1650px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-300 bg-[#dce8fc] text-slate-900">
                        {PRIME_AWARDEE_COLUMNS.map((col) => {
                          const isSortable = Boolean(col.sortable);
                          const isActive =
                            isSortable && primeSort.key === col.key;
                          return (
                            <th
                              key={col.key}
                              onClick={
                                isSortable
                                  ? () => handlePrimeSort(col.key)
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
                                      ? primeSort.direction === "asc"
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
                      {paginatedPrimeAwardees.length > 0 ? (
                        paginatedPrimeAwardees.map((row) => (
                          <tr key={row.id} className="hover:bg-slate-50/80">
                            {PRIME_AWARDEE_COLUMNS.map((col) => {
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
                                  className={`max-w-[220px] truncate px-3.5 py-2.5 ${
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
                            colSpan={PRIME_AWARDEE_COLUMNS.length}
                            className="px-4 py-10 text-center text-slate-500"
                          >
                            No prime awardees available for this vehicle yet.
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
                      value={primePageSize}
                      onChange={(e) => {
                        setPrimePageSize(Number(e.target.value));
                        setPrimePage(0);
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

                  {primeTotalPages > 1 && (
                    <form
                      onSubmit={handlePrimeJumpToPage}
                      className="flex items-center gap-1.5"
                    >
                      <span>Jump to:</span>
                      <input
                        type="number"
                        min={1}
                        max={primeTotalPages}
                        value={primeJumpInput}
                        onChange={(e) => setPrimeJumpInput(e.target.value)}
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

                  {primeTotalPages > 0 && (
                    <PaginationControls
                      currentPage={primePage}
                      totalPages={primeTotalPages}
                      pageNumbers={primePageNumbers}
                      onPageChange={setPrimePage}
                    />
                  )}
                </div>
              </section>
            )}

            {/* Tab: Task Orders */}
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
                  <FilterBuilderPanel
                    activeSubTab={filterSubTab}
                    onSelectSubTab={setFilterSubTab}
                    filterClauses={filterClauses}
                    unusedFilterCategories={unusedFilterCategories}
                    filterValueSuggestions={filterValueSuggestions}
                    savedFilters={savedFilters}
                    isSavingFilter={isSavingFilter}
                    saveFilterName={saveFilterName}
                    onChangeSaveFilterName={setSaveFilterName}
                    onStartSavingFilter={() => setIsSavingFilter(true)}
                    onCancelSavingFilter={() => {
                      setIsSavingFilter(false);
                      setSaveFilterName("");
                    }}
                    onConfirmSaveFilter={handleConfirmSaveFilter}
                    onAddFilterClause={handleAddFilterClause}
                    onDeleteFilterClause={handleDeleteFilterClause}
                    onToggleFilterClause={handleToggleFilterClause}
                    onChangeClauseCategory={handleChangeClauseCategory}
                    onClauseInputChange={handleClauseInputChange}
                    onAddClauseValue={handleAddClauseValue}
                    onRemoveClauseValue={handleRemoveClauseValue}
                    onRestoreDefault={handleRestoreDefaultFilters}
                    onApplyFilters={handleApplyFilters}
                    onLoadSavedFilter={(clauses) => {
                      setFilterClauses(clauses);
                      setAppliedFilterClauses(clauses);
                      setFilterSubTab("recommended");
                      setTaskOrderPage(0);
                    }}
                  />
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
                            No task orders available for this vehicle yet.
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
    </div>
  );
}

function FilterBuilderPanel({
  activeSubTab,
  onSelectSubTab,
  filterClauses,
  unusedFilterCategories,
  filterValueSuggestions,
  savedFilters,
  isSavingFilter,
  saveFilterName,
  onChangeSaveFilterName,
  onStartSavingFilter,
  onCancelSavingFilter,
  onConfirmSaveFilter,
  onAddFilterClause,
  onDeleteFilterClause,
  onToggleFilterClause,
  onChangeClauseCategory,
  onClauseInputChange,
  onAddClauseValue,
  onRemoveClauseValue,
  onRestoreDefault,
  onApplyFilters,
  onLoadSavedFilter,
}) {
  return (
    <div className="mb-6 w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
      {/* Filter Header + Recommended / Saved / Shared Tabs */}
      <div className="flex flex-wrap items-center gap-6 border-b border-blue-200/80 pb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-slate-800">
            Choose a Filter
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Based on your selection, options &amp; filter inputs may change.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50/70 p-0.5">
          {FILTER_SUB_TABS.map((subTab) => {
            const isSelected = activeSubTab === subTab.id;
            return (
              <button
                key={subTab.id}
                type="button"
                onClick={() => onSelectSubTab(subTab.id)}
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

      {activeSubTab === "recommended" && (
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
                    FILTER_CATEGORIES.find((c) => c.key === clause.categoryKey) ||
                    FILTER_CATEGORIES[1];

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
                            onClick={() => onAddFilterClause(rowIdx)}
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
                            onClick={() => onDeleteFilterClause(clause.id)}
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
                          onChange={() => onToggleFilterClause(clause.id)}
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
                              onChangeClauseCategory(clause.id, e.target.value)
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
                              <option key={opt.key} value={opt.key}>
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
                                onClauseInputChange(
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
                                onClauseInputChange(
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
                                  onClauseInputChange(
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
                                  onClauseInputChange(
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
                                    onRemoveClauseValue(clause.id, val)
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
                                onClauseInputChange(
                                  clause.id,
                                  "inputText",
                                  e.target.value
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  onAddClauseValue(clause.id);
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
                            <datalist id={`filter-options-${clause.id}`}>
                              {(
                                filterValueSuggestions[clause.categoryKey] || []
                              ).map((opt) => (
                                <option key={opt} value={opt} />
                              ))}
                            </datalist>
                            <button
                              type="button"
                              aria-label={`Add ${catMeta.label} value`}
                              onClick={() => onAddClauseValue(clause.id)}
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
              onSubmit={onConfirmSaveFilter}
              className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
            >
              <input
                type="text"
                value={saveFilterName}
                onChange={(e) => onChangeSaveFilterName(e.target.value)}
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
                onClick={onCancelSavingFilter}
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
                onClick={() => onAddFilterClause()}
                disabled={unusedFilterCategories.length === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>+</span>
                <span>Add Clause</span>
              </button>

              <button
                type="button"
                onClick={onStartSavingFilter}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <SaveFloppyIcon />
                <span>Save Filter</span>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onRestoreDefault}
                className="cursor-pointer text-xs font-medium text-slate-600 transition hover:text-slate-900"
              >
                Restore Default
              </button>

              <button
                type="button"
                onClick={onApplyFilters}
                className="cursor-pointer rounded-md bg-[#ffd426] px-4 py-1.5 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-amber-400"
              >
                Apply Filter
              </button>
            </div>
          </div>
        </>
      )}

      {activeSubTab === "saved" && (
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
                    onClick={() => onLoadSavedFilter(sf.clauses)}
                    className="cursor-pointer rounded-md bg-[#ffd426] px-3 py-1 font-semibold text-slate-900 hover:bg-amber-400"
                  >
                    Load &amp; Apply
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-xs text-slate-500">
              No saved filters yet. Configure clauses in Recommended and click
              Save Filter.
            </p>
          )}
        </div>
      )}

      {activeSubTab === "shared" && (
        <div className="py-6 text-center text-xs text-slate-500">
          No shared filters available.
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

function ClassificationGroup({ title, items }) {
  return (
    <div>
      <h3 className="mb-2.5 text-sm font-medium text-slate-700">{title}</h3>
      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map((item, idx) => (
            <li
              key={`${item.code}-${idx}`}
              className="flex items-center gap-3"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#eef4fc] text-xs font-semibold text-slate-700">
                {idx + 1}
              </span>
              <span className="text-xs text-slate-700 sm:text-[13px]">
                <strong className="font-semibold text-slate-900">
                  {item.code}
                </strong>
                {item.description ? ` - ${item.description}` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-xs text-slate-500">--</div>
      )}
    </div>
  );
}

function SaveFloppyIcon() {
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
        d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 4v5h7V4M8 21v-6h8v6"
      />
    </svg>
  );
}

function SearchSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function FilterSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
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

function VehicleOverviewIcon() {
  return (
    <svg
      className="h-4 w-4 text-slate-900"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path strokeLinecap="round" d="M12 11v5m0-8h.01" />
    </svg>
  );
}

function SecondaryTabIcon({ id }) {
  if (id === "prime-awardees") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-800"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.9}
      >
        <circle cx="9" cy="8" r="3" />
        <path
          strokeLinecap="round"
          d="M3 19c.7-2.2 2.8-3.5 6-3.5s5.3 1.3 6 3.5m1-11a2.5 2.5 0 0 1 0 5m2 6c-.4-1.5-1.5-2.5-3-3"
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
      strokeWidth={1.9}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8 21h8m-4-4v4m-5-17h10v5a5 5 0 0 1-10 0V4Zm-3 2h3v3a3 3 0 0 1-3-3Zm16 0h-3v3a3 3 0 0 0 3-3Z"
      />
    </svg>
  );
}

function VehicleTypeIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 9h6m-6 4h3m3 1 1.5 1.5L19 13"
      />
    </svg>
  );
}

function AwardsSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="12" cy="8" r="4.5" />
      <path d="M9 12.2 7.5 20l4.5-2.5L16.5 20 15 12.2" />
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