import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { marketIntelConfig } from "../config/marketIntelConfig";
import { fetchMarketIntelRecords } from "../api/marketIntelApi";
import FilterBuilder from "../components/FilterBuilder";

const PAGE_SIZE = 20;

const MATCH_OPTIONS = [
  { value: "starting", label: "Starting" },
  { value: "ending", label: "Ending" },
  { value: "contains", label: "Contains" },
  { value: "exact", label: "Exact match" },
];

function getFieldValue(row, field) {
  if (!row || !field) return undefined;
  if (row[field.key] !== undefined && row[field.key] !== null) {
    return row[field.key];
  }
  if (Array.isArray(field.fallbackKeys)) {
    for (const altKey of field.fallbackKeys) {
      if (row[altKey] !== undefined && row[altKey] !== null) {
        return row[altKey];
      }
    }
  }
  return undefined;
}

export default function MarketIntelDataPage() {
  const { type } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const accountCode = searchParams.get("accountExternalReferenceCode") || "";

  const normalizedType = type?.toLowerCase();
  const config = marketIntelConfig[normalizedType];

  const [mode, setMode] = useState("keyword");
  const [matchType, setMatchType] = useState("contains");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [appliedMatchType, setAppliedMatchType] = useState("contains");
  const [appliedFilters, setAppliedFilters] = useState([]);
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState(
    config?.defaultSort || { key: "id", direction: "desc" }
  );

  const [rows, setRows] = useState([]);
  const [optionsByField, setOptionsByField] = useState({});
  const [pagination, setPagination] = useState({
    page: 0,
    size: PAGE_SIZE,
    totalElements: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!config) return;
    setPage(0);
    setSearchInput("");
    setAppliedKeyword("");
    setMatchType("contains");
    setAppliedMatchType("contains");
    setAppliedFilters([]);
    setOptionsByField({});
    setSort(config.defaultSort || { key: "id", direction: "desc" });
  }, [type]);

  // Backend API se keyword, matchType, filters, aur sorting ke saath data fetch karein
  useEffect(() => {
    if (!config) return;
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const res = await fetchMarketIntelRecords({
          endpoint: config.endpoint,
          accountExternalReferenceCode: accountCode,
          page,
          size: PAGE_SIZE,
          keyword: appliedKeyword,
          matchType: appliedMatchType,
          filters: appliedFilters,
          sortBy: sort.key,
          sortDir: sort.direction,
        });

        if (!active) return;
        const incomingRows = Array.isArray(res?.data) ? res.data : [];
        setRows(incomingRows);
        setPagination(
          res?.pagination || {
            page,
            size: PAGE_SIZE,
            totalElements: incomingRows.length,
            totalPages: incomingRows.length > 0 ? 1 : 0,
          }
        );

        if (incomingRows.length > 0 && Array.isArray(config.filterFields)) {
          setOptionsByField((prev) => {
            const next = { ...prev };
            config.filterFields.forEach((field) => {
              if (field.type !== "multiSelect") return;
              const existingSet = new Set(next[field.key] || []);
              incomingRows.forEach((row) => {
                const val = getFieldValue(row, field);
                if (val !== undefined && val !== null && String(val).trim() !== "") {
                  existingSet.add(String(val).trim());
                }
              });
              next[field.key] = Array.from(existingSet).sort((a, b) =>
                a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
              );
            });
            return next;
          });
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to fetch records");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [
    config,
    accountCode,
    page,
    appliedKeyword,
    appliedMatchType,
    appliedFilters,
    sort,
  ]);

  const fieldMetaMap = useMemo(() => {
    if (!config?.filterFields) return {};
    return Object.fromEntries(config.filterFields.map((f) => [f.key, f]));
  }, [config]);

  // Keyword backend se filter hokar aayega; yahan sirf Filter tab aur Sorting apply hogi
  const displayedRows = useMemo(() => {
    if (!config) return [];
    let list = [...rows];

    if (appliedFilters.length > 0) {
      list = list.filter((row) =>
        appliedFilters.every((clause) => {
          const fieldMeta = fieldMetaMap[clause.fieldKey] || { key: clause.fieldKey };
          const rawVal = getFieldValue(row, fieldMeta);

          if (Array.isArray(clause.values) && clause.values.length > 0) {
            if (rawVal === undefined || rawVal === null) return false;
            const cellStr = String(rawVal).trim().toLowerCase();
            return clause.values.some((v) => cellStr === String(v).trim().toLowerCase());
          }

          if (clause.from?.trim() || clause.to?.trim()) {
            if (fieldMeta.type === "range") {
              const num = Number(rawVal);
              if (Number.isNaN(num)) return false;
              if (clause.from?.trim() && num < Number(clause.from)) return false;
              if (clause.to?.trim() && num > Number(clause.to)) return false;
              return true;
            }
            if (fieldMeta.type === "dateRange") {
              const dateStr = String(rawVal || "").slice(0, 10);
              if (!dateStr) return false;
              if (clause.from?.trim() && dateStr < clause.from.trim()) return false;
              if (clause.to?.trim() && dateStr > clause.to.trim()) return false;
              return true;
            }
          }

          return true;
        })
      );
    }

    if (sort?.key) {
      list.sort((a, b) => {
        const valA = a[sort.key];
        const valB = b[sort.key];
        if (valA == null && valB == null) return 0;
        if (valA == null) return 1;
        if (valB == null) return -1;

        const numA = Number(valA);
        const numB = Number(valB);
        const cmp =
          !Number.isNaN(numA) &&
          !Number.isNaN(numB) &&
          typeof valA !== "boolean" &&
          typeof valB !== "boolean"
            ? numA - numB
            : String(valA).localeCompare(String(valB), undefined, {
                numeric: true,
                sensitivity: "base",
              });

        return sort.direction === "asc" ? cmp : -cmp;
      });
    }

    return list;
  }, [config, rows, appliedFilters, fieldMetaMap, sort]);

  function handleApplySearch(e) {
    e.preventDefault();
    setDropdownOpen(false);
    setPage(0);
    setAppliedKeyword(searchInput);
    setAppliedMatchType(matchType);
  }

  function handleClearKeyword() {
    setPage(0);
    setSearchInput("");
    setAppliedKeyword("");
  }

  function handleRestoreAllFilters() {
    setPage(0);
    setAppliedFilters([]);
    setAppliedKeyword("");
    setSearchInput("");
  }

  function handleSort(columnKey) {
    setPage(0);
    setSort((prev) =>
      prev.key === columnKey
        ? { key: columnKey, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key: columnKey, direction: "asc" }
    );
  }

  function handleRowLinkClick(row, col) {
    if (normalizedType === "awards" && col.key === "awardId") {
      const targetAwardId = row?.awardId ?? row?.id;
      if (targetAwardId != null && String(targetAwardId).trim() !== "") {
        navigate(encodeURIComponent(String(targetAwardId).trim()), {
          relative: "path",
        });
      }
      return;
    }

    if (
      normalizedType === "solicitations" &&
      (col.key === "solicitationNumber" ||
        col.key === "solicitationTitle" ||
        col.key === "title" ||
        col.type === "link")
    ) {
      const targetSolicitationNumber = row?.solicitationNumber;
      if (
        targetSolicitationNumber != null &&
        String(targetSolicitationNumber).trim() !== ""
      ) {
        navigate(encodeURIComponent(String(targetSolicitationNumber).trim()), {
          relative: "path",
        });
      }
      return;
    }

    if (
      normalizedType === "vehicles" &&
      (col.key === "contractKey" ||
        col.key === "vehicleKey" ||
        col.type === "link")
    ) {
      const targetContractKey = row?.contractKey ?? row?.vehicleKey;
      if (
        targetContractKey != null &&
        String(targetContractKey).trim() !== ""
      ) {
        navigate(encodeURIComponent(String(targetContractKey).trim()), {
          relative: "path",
        });
      }
      return;
    }

    if (
      normalizedType === "contracts" &&
      (col.key === "contractNumber" || col.key === "contractTitle")
    ) {
      const targetContractNumber = row?.contractNumber;
      if (
        targetContractNumber != null &&
        String(targetContractNumber).trim() !== ""
      ) {
        navigate(encodeURIComponent(String(targetContractNumber).trim()), {
          relative: "path",
        });
      }
    }
  }

  function handleExportCsv() {
    if (!config || displayedRows.length === 0) return;
    const headers = config.columns.map((c) => `"${c.label}"`).join(",");
    const csvRows = displayedRows.map((row) =>
      config.columns
        .map((col) => `"${String(row[col.key] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[headers, ...csvRows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}-page-${page + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const isClientFiltered = displayedRows.length !== rows.length;
  const effectiveTotalElements = isClientFiltered
    ? displayedRows.length
    : pagination.totalElements || displayedRows.length;

  const effectiveTotalPages = isClientFiltered
    ? displayedRows.length > 0
      ? 1
      : 0
    : pagination.totalPages || 0;

  const pageNumbers = useMemo(() => {
    const total = effectiveTotalPages;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i);

    const items = [];
    const start = Math.max(0, Math.min(page - 2, total - 5));
    const end = Math.min(total - 1, start + 4);
    for (let i = start; i <= end; i++) items.push(i);
    if (end < total - 2) items.push("ellipsis");
    if (end < total - 1) items.push(total - 1);
    return items;
  }, [page, effectiveTotalPages]);

  if (!config) {
    return (
      <div className="p-8 text-center text-slate-600">
        Unknown section: <strong>{type}</strong>
      </div>
    );
  }

  const startEntry =
    effectiveTotalElements === 0
      ? 0
      : isClientFiltered
        ? 1
        : page * PAGE_SIZE + 1;
  const endEntry = isClientFiltered
    ? displayedRows.length
    : Math.min((page + 1) * PAGE_SIZE, effectiveTotalElements);

  const selectedMatchLabel =
    MATCH_OPTIONS.find((opt) => opt.value === matchType)?.label || "Contains";
  const appliedMatchLabel =
    MATCH_OPTIONS.find((opt) => opt.value === appliedMatchType)?.label || "Contains";

  return (
    <section className="min-h-[calc(100vh-140px)] bg-white">
      {/* Top Header + Toggle + Export */}
      <div className="border-b border-slate-200 px-6 pb-5 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-[28px] font-bold leading-9 text-[#111827]">
              {config.title}
            </h1>

            {/* Keyword / Filter Segmented Toggle */}
            <div className="inline-flex rounded-lg border border-slate-300 bg-white shadow-xs">
              <button
                type="button"
                onClick={() => setMode("keyword")}
                className={`flex cursor-pointer items-center gap-2 rounded-l-lg px-4 py-2 text-sm font-medium transition ${
                  mode === "keyword"
                    ? "border border-[#2f63e8] bg-[#edf3ff] text-[#1d4ed8]"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <SearchIcon />
                Keyword
              </button>
              <button
                type="button"
                onClick={() => setMode("filter")}
                className={`flex cursor-pointer items-center gap-2 rounded-r-lg px-4 py-2 text-sm font-medium transition ${
                  mode === "filter"
                    ? "border border-[#2f63e8] bg-[#edf3ff] text-[#1d4ed8]"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <FilterIcon />
                Filter
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={displayedRows.length === 0}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ExportIcon />
            Export
          </button>
        </div>

        {/* Keyword Search Bar OR Filter Builder */}
        {mode === "keyword" ? (
          <div>
            <form
              onSubmit={handleApplySearch}
              className="mx-auto mt-4 flex max-w-[920px] items-stretch rounded-lg border border-slate-300 bg-white focus-within:border-[#2f63e8]"
            >
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={dropdownOpen}
                  onClick={() => setDropdownOpen((o) => !o)}
                  className={`flex h-full min-w-[145px] cursor-pointer items-center justify-between gap-3 rounded-l-lg border-r px-4 py-2.5 text-sm font-medium transition ${
                    dropdownOpen
                      ? "border-[#2f63e8] ring-1 ring-[#2f63e8] text-slate-800"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{selectedMatchLabel}</span>
                  <ChevronIcon open={dropdownOpen} />
                </button>

                {dropdownOpen && (
                  <ul
                    role="listbox"
                    className="absolute left-0 top-[calc(100%+4px)] z-30 w-48 rounded-xl border border-slate-200 bg-white py-2 shadow-lg"
                  >
                    {MATCH_OPTIONS.map((option) => {
                      const isSelected = option.value === matchType;
                      return (
                        <li key={option.value} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onClick={() => {
                              setMatchType(option.value);
                              setDropdownOpen(false);
                            }}
                            className={`w-full cursor-pointer px-4 py-2.5 text-left text-sm transition ${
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
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={config.searchPlaceholder}
                className="min-w-0 flex-1 px-4 py-2.5 text-sm text-slate-900 placeholder:italic placeholder:text-slate-400 outline-none"
              />

              <button
                type="submit"
                className="cursor-pointer rounded-r-lg bg-[#f5d000] px-6 py-2.5 text-sm font-semibold text-[#111827] transition hover:bg-[#e5c200]"
              >
                Apply
              </button>
            </form>

            {appliedKeyword.trim() && (
              <div className="mx-auto mt-2.5 flex max-w-[920px] items-center gap-2 text-xs text-slate-600">
                <span>Active search:</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfdbfe] bg-[#edf3ff] px-3 py-1 font-medium text-[#1d4ed8]">
                  <span>
                    {appliedMatchLabel}: &ldquo;{appliedKeyword.trim()}&rdquo;
                  </span>
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={handleClearKeyword}
                    className="cursor-pointer text-sm font-bold text-[#1d4ed8] hover:text-red-600"
                  >
                    ×
                  </button>
                </span>
              </div>
            )}
          </div>
        ) : (
          <FilterBuilder
            filterFields={config.filterFields || []}
            defaultFilterKeys={config.defaultFilterKeys || []}
            optionsByField={optionsByField}
            onApplyFilters={(filters) => {
              setPage(0);
              setAppliedFilters(filters);
            }}
            onRestoreDefault={handleRestoreAllFilters}
          />
        )}
      </div>

      {/* Pagination Bar + Data Table */}
      <div className="bg-[#f8fafc] px-6 py-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <p>
            Showing <span className="font-medium text-slate-800">{startEntry.toLocaleString()}</span> to{" "}
            <span className="font-medium text-slate-800">{endEntry.toLocaleString()}</span> of{" "}
            <span className="font-medium text-slate-800">{effectiveTotalElements.toLocaleString()}</span> entries
          </p>

          {effectiveTotalPages > 0 && (
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <PageBtn disabled={page === 0} onClick={() => setPage(0)} label="First">«</PageBtn>
              <PageBtn disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} label="Previous">‹</PageBtn>

              {pageNumbers.map((item, idx) =>
                item === "ellipsis" ? (
                  <span key={`e-${idx}`} className="px-2 text-slate-400">...</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    className={`min-w-[32px] cursor-pointer rounded px-2 py-1 text-sm font-medium transition ${
                      item === page
                        ? "bg-[#dbeafe] text-[#1d4ed8]"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {(item + 1).toLocaleString()}
                  </button>
                )
              )}

              <PageBtn
                disabled={page >= effectiveTotalPages - 1}
                onClick={() => setPage((p) => Math.min(effectiveTotalPages - 1, p + 1))}
                label="Next"
              >
                ›
              </PageBtn>
              <PageBtn
                disabled={page >= effectiveTotalPages - 1}
                onClick={() => setPage(effectiveTotalPages - 1)}
                label="Last"
              >
                »
              </PageBtn>
            </nav>
          )}
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-[#e8f1fd] text-[#111827]">
                <th className="w-12 px-4 py-3.5" aria-label="Action" />
                {config.columns.map((col) => {
                  const isActiveSort = sort.key === col.key;
                  const isSortable = col.sortable !== false;
                  return (
                    <th
                      key={col.key}
                      onClick={() => isSortable && handleSort(col.key)}
                      className={`group whitespace-nowrap px-4 py-3 font-semibold select-none transition-colors ${
                        isSortable ? "cursor-pointer hover:bg-[#c7defc]" : ""
                      } ${
                        isActiveSort
                          ? "border-x border-[#93c5fd] bg-[#b7d3fa]"
                          : ""
                      } ${col.align === "right" ? "text-right" : "text-left"}`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{col.label}</span>

                        {col.headerTooltip && (
                          <span
                            title={col.headerTooltip}
                            className="inline-flex text-slate-800"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <HeaderInfoIcon />
                          </span>
                        )}

                        {isSortable && (
                          <span
                            className={`inline-flex flex-col leading-none transition-opacity ${
                              isActiveSort
                                ? "opacity-100"
                                : "opacity-35 group-hover:opacity-100"
                            }`}
                          >
                            <span
                              className={`text-[11px] leading-[10px] ${
                                isActiveSort && sort.direction === "asc"
                                  ? "font-bold text-[#2563eb]"
                                  : isActiveSort
                                    ? "text-[#60a5fa]"
                                    : "text-slate-500"
                              }`}
                            >
                              ↑
                            </span>
                            <span
                              className={`text-[11px] leading-[10px] ${
                                isActiveSort && sort.direction === "desc"
                                  ? "font-bold text-[#2563eb]"
                                  : isActiveSort
                                    ? "text-[#60a5fa]"
                                    : "text-slate-500"
                              }`}
                            >
                              ↓
                            </span>
                          </span>
                        )}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-slate-800">
              {loading && (
                <tr>
                  <td colSpan={config.columns.length + 1} className="py-12 text-center text-slate-500">
                    Loading {config.title.toLowerCase()}...
                  </td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan={config.columns.length + 1} className="py-12 text-center text-red-600">
                    {error}
                  </td>
                </tr>
              )}

              {!loading && !error && displayedRows.length === 0 && (
                <tr>
                  <td colSpan={config.columns.length + 1} className="py-12 text-center text-slate-500">
                    No records found.
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                displayedRows.map((row, rowIndex) => (
                  <tr key={row.id ?? rowIndex} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-700">
                      <BadgeCheckIcon />
                    </td>
                    {config.columns.map((col) => {
                      const isSolicitationTitleCol =
                        normalizedType === "solicitations" &&
                        (col.key === "solicitationTitle" || col.key === "title");
                      const isVehicleContractKeyCol =
                        normalizedType === "vehicles" &&
                        (col.key === "contractKey" || col.key === "vehicleKey");
                      const isContractLinkCol =
                        normalizedType === "contracts" &&
                        (col.key === "contractNumber" || col.key === "contractTitle");
                      const isContractVehicleCol =
                        normalizedType === "contracts" &&
                        col.key === "vehicleKey";
                      const effectiveCellType = isContractVehicleCol
                        ? undefined
                        : isSolicitationTitleCol ||
                            isVehicleContractKeyCol ||
                            isContractLinkCol
                          ? "link"
                          : col.type;

                      return (
                        <td
                          key={col.key}
                          className={`max-w-[260px] truncate px-4 py-3 ${
                            col.align === "right" ? "text-right tabular-nums" : "text-left"
                          }`}
                          title={row[col.key] != null ? String(row[col.key]) : ""}
                        >
                          {formatCell(row[col.key], effectiveCellType, () =>
                            handleRowLinkClick(row, col)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function formatCell(value, type, onLinkClick) {
  if (value === null || value === undefined || value === "") return "--";

  if (type === "currency") {
    const num = Number(value);
    if (Number.isNaN(num)) return value;
    return num.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
  }

  if (type === "link") {
    return (
      <button
        type="button"
        onClick={onLinkClick}
        className="max-w-full cursor-pointer truncate bg-transparent p-0 text-left text-[#111827] underline decoration-slate-500 underline-offset-2 hover:text-[#2f63e8]"
      >
        {value}
      </button>
    );
  }

  if (type === "infoLink") {
    return (
      <span className="inline-flex items-center gap-1.5">
        <InfoIcon />
        <span className="cursor-pointer truncate underline decoration-slate-500 underline-offset-2 hover:text-[#2f63e8]">
          {value}
        </span>
      </span>
    );
  }

  return value;
}

function PageBtn({ children, disabled, onClick, label }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-pointer rounded px-2 py-1 text-base text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={`text-[#2f63e8] transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 10v8m0 0-3-3m3 3 3-3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 16.5A4.5 4.5 0 0 0 17.5 8h-.6A6 6 0 1 0 5 14.5" strokeLinecap="round" />
    </svg>
  );
}

function BadgeCheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.5 14.8 4l3.2-.2 1.4 2.9 2.6 1.8-.5 3.1.5 3.1-2.6 1.8-1.4 2.9-3.2-.2L12 21.5 9.2 20l-3.2.2-1.4-2.9L2 15.5l.5-3.1L2 9.3l2.6-1.8L6 4.6l3.2.2L12 2.5Z" />
      <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-slate-700">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" strokeLinecap="round" />
    </svg>
  );
}

function HeaderInfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="16" rx="3" />
      <path d="M10 19l2 2.5 2-2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 10v4m0-7h.01" strokeLinecap="round" />
    </svg>
  );
}