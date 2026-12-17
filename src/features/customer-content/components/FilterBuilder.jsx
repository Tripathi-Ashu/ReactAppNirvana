import { useCallback, useEffect, useRef, useState } from "react";
 
function createClause(fieldKey = "") {
  return {
    id: `${fieldKey || "blank"}-${Math.random().toString(36).slice(2, 8)}`,
    enabled: true,
    fieldKey,
    values: [],
    searchText: "",
    from: "",
    to: "",
  };
}
export default function FilterBuilder({
  filterFields = [],
  defaultFilterKeys = [],
  optionsByField = {},
  onApplyFilters,
  onRestoreDefault,
}) {
  const [activeTab, setActiveTab] = useState("recommended");
  const [clauses, setClauses] = useState([]);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const containerRef = useRef(null);
 
  const buildDefaults = useCallback(() => {
    const validDefaultKey = defaultFilterKeys.find((k) =>
      filterFields.some((f) => f.key === k)
    );
    const firstKey = validDefaultKey || filterFields[0]?.key;
    return firstKey ? [createClause(firstKey)] : [];
  }, [defaultFilterKeys, filterFields]);
 
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setClauses(buildDefaults());
      setOpenDropdownId(null);
    });
    return () => {
      active = false;
    };
  }, [buildDefaults]);
 
  useEffect(() => {
    function handleOutsideClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenDropdownId(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);
 
  const fieldMap = Object.fromEntries(filterFields.map((f) => [f.key, f]));
  const maxClauses = filterFields.length;
  const canAddMore = clauses.length < maxClauses;
  const usedFieldKeys = new Set(
    clauses.map((c) => c.fieldKey).filter(Boolean)
  );
 
  function addClauseAt(index) {
    setOpenDropdownId(null);
    setClauses((prev) => {
      if (prev.length >= filterFields.length) return prev;
      const next = [...prev];
      next.splice(index + 1, 0, createClause(""));
      return next;
    });
  }
 
  function removeClause(id) {
    if (openDropdownId === id) setOpenDropdownId(null);
    setClauses((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      return remaining.length > 0 ? remaining : buildDefaults();
    });
  }
 
  function updateClause(id, patch) {
    setClauses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  }
 
  function toggleOption(clause, optionValue) {
    const exists = clause.values.includes(optionValue);
    const nextValues = exists
      ? clause.values.filter((v) => v !== optionValue)
      : [...clause.values, optionValue];
    updateClause(clause.id, { values: nextValues, searchText: "" });
    setOpenDropdownId(null);
  }
 
  function handleRestoreDefault() {
    const defaults = buildDefaults();
    setClauses(defaults);
    setOpenDropdownId(null);
    if (onRestoreDefault) {
      onRestoreDefault();
    } else {
      onApplyFilters([]);
    }
  }
 
  function handleApply() {
    setOpenDropdownId(null);
    const active = clauses.filter((c) => {
      if (!c.enabled || !c.fieldKey) return false;
      const field = fieldMap[c.fieldKey];
      if (!field) return false;
      if (field.type === "range" || field.type === "dateRange") {
        return Boolean(c.from.trim() || c.to.trim());
      }
      return Array.isArray(c.values) && c.values.length > 0;
    });
    onApplyFilters(active);
  }
 
  return (
    <div
      ref={containerRef}
      className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      {/* Header + Recommended / Saved / Shared Tabs */}
      <div className="flex flex-wrap items-center gap-6 border-b border-[#dbeafe] pb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Choose a Filter</h2>
          <p className="text-xs text-slate-500">
            Based on your selection, options &amp; filter inputs may change.
          </p>
        </div>
 
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-sm">
          {["recommended", "saved", "shared"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`cursor-pointer rounded-md px-4 py-1.5 capitalize transition ${
                activeTab === tab
                  ? "bg-white font-medium text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>
 
      {/* Column Headers */}
      <div className="mt-4 grid grid-cols-[44px_52px_44px_minmax(180px,280px)_1fr] items-center gap-3 text-xs font-semibold text-slate-600">
        <span className="text-center">Add</span>
        <span className="text-center">Delete</span>
        <span className="text-center">Use</span>
        <span>Category</span>
        <span>Value</span>
      </div>
 
      {/* Filter Rows */}
      <div className="mt-2 space-y-2.5">
        {clauses.map((clause, index) => {
          const field = clause.fieldKey ? fieldMap[clause.fieldKey] : null;
          const availableFields = filterFields.filter(
            (opt) => opt.key === clause.fieldKey || !usedFieldKeys.has(opt.key)
          );
          const rawOptions = clause.fieldKey
            ? optionsByField[clause.fieldKey] || []
            : [];
          const query = (clause.searchText || "").trim().toLowerCase();
          const filteredOptions = query
            ? rawOptions.filter((opt) =>
                String(opt).toLowerCase().includes(query)
              )
            : rawOptions;
          const isDropdownOpen = openDropdownId === clause.id;
 
          return (
            <div
              key={clause.id}
              className="grid grid-cols-[44px_52px_44px_minmax(180px,280px)_1fr] items-center gap-3"
            >
              <button
                type="button"
                aria-label="Add clause below"
                disabled={!canAddMore}
                title={
                  canAddMore
                    ? "Add clause below"
                    : `Maximum ${maxClauses} filter clauses allowed`
                }
                onClick={() => addClauseAt(index)}
                className="mx-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded text-lg font-bold text-emerald-600 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
              >
                +
              </button>
 
              <button
                type="button"
                aria-label="Delete clause"
                onClick={() => removeClause(clause.id)}
                className="mx-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded text-base font-bold text-red-500 hover:bg-red-50"
              >
                ×
              </button>
 
              <div className="flex justify-center">
                <input
                  type="checkbox"
                  checked={clause.enabled}
                  onChange={(e) =>
                    updateClause(clause.id, { enabled: e.target.checked })
                  }
                  className="h-4 w-4 cursor-pointer accent-[#2f63e8]"
                />
              </div>
 
              {/* Category Select (only unselected fields + current row's field) */}
              <select
                value={clause.fieldKey}
                onChange={(e) => {
                  setOpenDropdownId(null);
                  updateClause(clause.id, {
                    fieldKey: e.target.value,
                    values: [],
                    searchText: "",
                    from: "",
                    to: "",
                  });
                }}
                className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#2f63e8] ${
                  clause.fieldKey ? "text-slate-800" : "text-slate-400"
                }`}
              >
                <option value="" disabled>
                  Select category
                </option>
                {availableFields.map((opt) => (
                  <option key={opt.key} value={opt.key} className="text-slate-800">
                    {opt.label}
                  </option>
                ))}
              </select>
 
              {/* Dynamic Value Input */}
              {!field ? (
                <input
                  type="text"
                  disabled
                  placeholder="Select a category first"
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400 outline-none"
                />
              ) : field.type === "range" ? (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="From"
                    value={clause.from}
                    onChange={(e) => updateClause(clause.id, { from: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2f63e8]"
                  />
                  <input
                    type="number"
                    placeholder="To"
                    value={clause.to}
                    onChange={(e) => updateClause(clause.id, { to: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2f63e8]"
                  />
                </div>
              ) : field.type === "dateRange" ? (
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-slate-300">
                    <span className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                      Starting date
                    </span>
                    <input
                      type="date"
                      value={clause.from}
                      onChange={(e) => updateClause(clause.id, { from: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm text-slate-800 outline-none"
                    />
                  </div>
                  <span className="text-slate-400">-</span>
                  <div className="flex flex-1 items-center overflow-hidden rounded-lg border border-slate-300">
                    <span className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600">
                      Ending date
                    </span>
                    <input
                      type="date"
                      value={clause.to}
                      onChange={(e) => updateClause(clause.id, { to: e.target.value })}
                      className="w-full px-3 py-1.5 text-sm text-slate-800 outline-none"
                    />
                  </div>
                </div>
              ) : (
                /* Multi-select Category Dropdown with Chips */
                <div className="relative">
                  <div
                    onClick={() => setOpenDropdownId(clause.id)}
                    className={`flex min-h-[38px] w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border bg-white py-1 pl-2.5 pr-9 text-sm transition ${
                      isDropdownOpen
                        ? "border-[#2f63e8] ring-1 ring-[#2f63e8]"
                        : "border-slate-300 hover:border-slate-400"
                    }`}
                  >
                    {clause.values.map((val) => (
                      <span
                        key={val}
                        className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800"
                      >
                        <span>{val}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${val}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const nextValues = clause.values.filter((v) => v !== val);
                            updateClause(clause.id, { values: nextValues });
                          }}
                          className="cursor-pointer text-slate-500 hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
 
                    <input
                      type="text"
                      value={clause.searchText}
                      onFocus={() => setOpenDropdownId(clause.id)}
                      onChange={(e) => {
                        setOpenDropdownId(clause.id);
                        updateClause(clause.id, { searchText: e.target.value });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && clause.searchText.trim()) {
                          e.preventDefault();
                          toggleOption(clause, clause.searchText.trim());
                        }
                      }}
                      placeholder={
                        clause.values.length === 0
                          ? field?.placeholder || `Select ${field?.label || "value"}`
                          : ""
                      }
                      className="min-w-[140px] flex-1 bg-transparent py-0.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none"
                    />
 
                    <button
                      type="button"
                      aria-label="Toggle options"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenDropdownId((prev) =>
                          prev === clause.id ? null : clause.id
                        );
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-base font-medium text-slate-500 hover:text-[#2f63e8]"
                    >
                      +
                    </button>
                  </div>
 
                  {/* Category-specific Options List */}
                  {isDropdownOpen && (
                    <div className="absolute left-0 top-[calc(100%+4px)] z-30 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                      {filteredOptions.length === 0 ? (
                        <div className="px-4 py-2.5 text-xs text-slate-400">
                          {clause.searchText.trim()
                            ? `Press Enter to add "${clause.searchText.trim()}"`
                            : `No ${field?.label || "options"} available`}
                        </div>
                      ) : (
                        filteredOptions.map((optionVal) => {
                          const isSelected = clause.values.includes(optionVal);
                          return (
                            <button
                              key={optionVal}
                              type="button"
                              onClick={() => toggleOption(clause, optionVal)}
                              className={`flex w-full cursor-pointer items-center justify-between px-4 py-2 text-left text-sm transition ${
                                isSelected
                                  ? "bg-[#edf3ff] font-semibold text-slate-900"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span className="truncate">{optionVal}</span>
                              {isSelected && (
                                <span className="ml-2 font-bold text-red-500">×</span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
 
      {/* Footer Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!canAddMore}
            title={
              canAddMore
                ? "Add another filter clause"
                : `Maximum ${maxClauses} filter clauses allowed`
            }
            onClick={() => addClauseAt(clauses.length - 1)}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
          >
            + Add Clause
          </button>
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400"
          >
            Save Filter
          </button>
        </div>
 
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleRestoreDefault}
            className="cursor-pointer text-sm font-medium text-slate-700 hover:text-[#2f63e8]"
          >
            Restore Default
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="cursor-pointer rounded-lg bg-[#f5d000] px-5 py-2 text-sm font-semibold text-[#111827] hover:bg-[#e5c200]"
          >
            Apply Filter
          </button>
        </div>
      </div>
    </div>
  );
}
