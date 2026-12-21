
import { useState } from "react";

import {
  advancedFilterCategories,
  createDefaultAdvancedFilters,
  getAdvancedFilterOptions,
} from "../../utils/advancedLeadFilter";

const inputClass =
  "h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-[15px] text-[#111827] outline-none focus:border-blue-500";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-3 text-sm font-semibold text-[#374151] shadow-md hover:bg-slate-50 disabled:opacity-50";

export default function AdvancedLeadFilters({
  leads = [],
  filters,
  onChange,
  onApply,
  onReset,
  savedFilters = [],
  savedFilterError = "",
  onSelectSavedFilter,
  onDeleteSavedFilter,
  onSaveFilter,
  categories = advancedFilterCategories,
  defaultCategory = "category",
  searchPlaceholder = "Search keywords, NAICS, solicitations...",
  valuePlaceholder = "Select values",
}) {
  const [activeTab, setActiveTab] = useState("Default");
  const [selectedSavedFilterId, setSelectedSavedFilterId] =
  useState("");
const hasFilterValues =
  filters.search.trim() !== "" ||
  filters.clauses.some(
    (clause) =>
      clause.enabled &&
      clause.values.length > 0
  );
  function addClause() {
    onChange({
      ...filters,
      clauses: [
        ...filters.clauses,
        {
          id: crypto.randomUUID(),
          enabled: true,
          category: categories[0].value,
          values: [],
        },
      ],
    });
  }

  function removeClause(id) {
    onChange({
      ...filters,
      clauses: filters.clauses.filter(
        (clause) => clause.id !== id
      ),
    });
  }

  function updateClause(id, changes) {
    onChange({
      ...filters,
      clauses: filters.clauses.map((clause) =>
        clause.id === id
          ? { ...clause, ...changes }
          : clause
      ),
    });
  }

function restoreDefault() {
  setActiveTab("Default");
  setSelectedSavedFilterId("");
  const defaultFilters =
    createDefaultAdvancedFilters(defaultCategory);

  if (onReset) {
    onReset(defaultFilters);
  } else {
    onChange(defaultFilters);
  }
}

  return (
    <section
      aria-label="Advanced lead filters"
      className="mx-4 my-4 rounded-[24px] border-[3px] border-[#E0E2E4] bg-white p-5 shadow-md sm:mx-8 sm:p-6"
    >
      {/* Keyword search */}
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
          <SearchIcon />
        </span>

        <input
          type="search"
          aria-label="Search keywords"
          placeholder={searchPlaceholder}
          value={filters.search}
          onChange={(event) =>
            onChange({
              ...filters,
              search: event.target.value,
            })
          }
          className={`${inputClass} pl-11`}
        />
      </div>

      {/* Choose filter */}
      <div className="mt-8 flex flex-wrap items-center gap-4 border-b-4 border-[#D5E3FA] pb-3">

        <div>
          <h2 className="text-base font-semibold text-[#111827]">
            Choose a Filter
          </h2>

          <p className="mt-1 text-[15px] text-[#4B5563]">
            Based on your selection, options & filter inputs may change.
          </p>
        </div>

        <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F8F8F8] p-1">

          {["Default", "Saved", "Shared"].map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-4 py-3 text-sm font-medium ${
                activeTab === tab
                  ? "bg-white text-[#111827] shadow-sm"
                  : "text-[#4B5563] hover:bg-white"
              }`}
            >
              {tab}
            </button>
          ))}

        </div>
      </div>
      {activeTab === "Saved" && (
  <div className="mt-5 flex flex-wrap items-center gap-3">

    <select
      aria-label="Select saved filter"
      value={selectedSavedFilterId}
      onChange={(event) => {
        const id = event.target.value;

        setSelectedSavedFilterId(id);

        const selectedFilter = savedFilters.find(
          (item) => item.id === id
        );

        if (selectedFilter) {
          onSelectSavedFilter?.(selectedFilter);
        }
      }}
      className={`${inputClass} max-w-md`}
    >
      <option value="">Select saved filter</option>

      {savedFilters.map((item) => (
        <option key={item.id} value={item.id}>
          {item.filterName}
        </option>
      ))}
    </select>

    <button
      type="button"
      disabled={!selectedSavedFilterId}
      onClick={async () => {
        if (
          !window.confirm(
            "Are you sure you want to delete this saved filter?"
          )
        ) {
          return;
        }

        await onDeleteSavedFilter?.(
          selectedSavedFilterId
        );

        setSelectedSavedFilterId("");
      }}
      className="rounded-lg border border-red-200 px-4 py-2 text-red-600 disabled:opacity-40"
    >
      Delete Filter
    </button>

    {savedFilters.length === 0 && (
      <p className="text-sm text-[#6B7280]">
        No saved filters available.
      </p>
    )}

    {savedFilterError && (
      <p role="alert" className="text-sm text-red-600">
        {savedFilterError}
      </p>
    )}
  </div>
)}
      {/* Filter clauses */}
      {activeTab !== "Shared" ? (
        <div className="mt-5 space-y-4">

          {filters.clauses.map((clause, index) => (
            <div
              key={clause.id}
              className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[60px_60px_50px_minmax(180px,1fr)_minmax(250px,2.4fr)]"
            >

              {/* Add */}
              <div className="text-center">
                {index === 0 && (
                  <p className="mb-2 text-sm">Add</p>
                )}

                <button
                  type="button"
                  aria-label="Add filter clause"
                  onClick={addClause}
                  className="h-11 text-3xl text-[#10B981]"
                >
                  +
                </button>
              </div>

              {/* Delete */}
              <div className="text-center">
                {index === 0 && (
                  <p className="mb-2 text-sm">Delete</p>
                )}

                <button
                  type="button"
                  aria-label="Delete filter clause"
                  disabled={filters.clauses.length === 1}
                  onClick={() => removeClause(clause.id)}
                  className="h-11 text-2xl text-red-500 disabled:invisible"
                >
                  ×
                </button>
              </div>

              {/* Use */}
              <div className="text-center">
                {index === 0 && (
                  <p className="mb-2 text-sm">Use</p>
                )}

                <div className="flex h-11 items-center justify-center">
                  <input
                    type="checkbox"
                    aria-label="Use filter clause"
                    checked={clause.enabled}
                    onChange={(event) =>
                      updateClause(clause.id, {
                        enabled: event.target.checked,
                      })
                    }
                    className="h-5 w-5 accent-[#3064E8]"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                {index === 0 && (
                  <p className="mb-2 text-sm">Category</p>
                )}

                <select
                  aria-label="Filter category"
                  value={clause.category}
                  onChange={(event) =>
                    updateClause(clause.id, {
                      category: event.target.value,
                      values: [],
                    })
                  }
                  className={inputClass}
                >
                  {categories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multiple values */}
              <div>
                {index === 0 && (
                  <p className="mb-2 text-sm">Value</p>
                )}

               <MultiValueSelect
  values={clause.values}
  options={getAdvancedFilterOptions(
    clause.category,
    leads
  )}
  placeholder={valuePlaceholder}
  onChange={(values) =>
    updateClause(clause.id, { values })
  }
/>
              </div>

            </div>
          ))}

        </div>
      ) : (
        <div className="py-8 text-center text-sm text-[#6B7280]">
          {activeTab === "Saved"
            ? "No saved filters available."
            : "No shared filters available."}
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-9 flex flex-wrap items-center justify-between gap-4">

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("Default");
              addClause();
            }}
            className={buttonClass}
          >
            <span className="text-xl leading-none">+</span>
            Add Clause
          </button>

         <button
  type="button"
  disabled={
    !hasFilterValues ||
    typeof onSaveFilter !== "function"
  }
  onClick={() => onSaveFilter(filters)}
  className={buttonClass}
>
  <SaveIcon />
  Save Filter
</button>
        </div>

        <div className="flex flex-wrap items-center gap-4">

          <button
            type="button"
            onClick={restoreDefault}
            className="px-3 py-2 text-sm font-semibold text-[#374151] hover:underline"
          >
            Restore Default
          </button>

          <button
            type="button"
            disabled={activeTab === "Shared"}
            onClick={() => onApply(filters)}
            className="rounded-lg bg-[#FFD600] px-5 py-3 text-sm font-semibold text-[#111827] shadow-md hover:bg-[#F2C900] disabled:opacity-50"
          >
            Apply Filter
          </button>

        </div>
      </div>
    </section>
  );
}


function MultiValueSelect({
  values = [],
  options = [],
  onChange,
  placeholder = "Select values",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const visibleOptions = options.filter((option) =>
    option.label
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function toggleValue(value) {
    onChange(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value]
    );

    setSearch("");
  }

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          setOpen(false);
          setSearch("");
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
          setSearch("");
        }
      }}
    >
      {/* Selected values and inline search */}
      <div
        className={`flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border bg-white px-3 py-2 ${
          open
            ? "border-[#4385E8] ring-1 ring-[#4385E8]"
            : "border-[#D1D5DB]"
        }`}
      >
        {values.map((value) => {
          const option = options.find(
            (item) => item.value === value
          );

          return (
            <span
              key={value}
              className="inline-flex items-center gap-2 rounded-md border border-[#D1D5DB] bg-[#F8F8F8] px-2 py-0.5 text-sm text-[#4B5563]"
            >
              {option?.label || value}

              <button
                type="button"
                aria-label={`Remove ${option?.label || value}`}
                onClick={() => toggleValue(value)}
                className="font-bold text-[#9CA3AF] hover:text-red-500"
              >
                ×
              </button>
            </span>
          );
        })}

        {/* Inline search */}
        <input
          type="text"
          aria-label="Search filter values"
          value={search}
          placeholder={
  values.length === 0
    ? placeholder
    : ""
}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setSearch(event.target.value);
            setOpen(true);
          }}
          className="min-w-[60px] flex-1 bg-transparent text-sm text-[#374151] outline-none"
        />

        {/* Dropdown arrow */}
        <button
          type="button"
          aria-label="Toggle filter options"
          aria-expanded={open}
          onClick={() =>
            setOpen((previous) => !previous)
          }
          className="shrink-0 text-[#9CA3AF]"
        >
          <ChevronIcon />
        </button>
      </div>

      {/* Dropdown options */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 rounded-b-lg border border-[#D1D5DB] bg-white p-3 shadow-lg">

          <div className="max-h-56 space-y-1 overflow-y-auto">

            {visibleOptions.map((option) => {
              const selected = values.includes(
                option.value
              );

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    toggleValue(option.value)
                  }
                  className="group flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-[15px] font-semibold text-[#4B5563] hover:bg-[#EFF6FC] hover:text-[#111827]"
                >
                  {option.label}

                  {selected ? (
                    <span className="text-xl font-bold">
                      <span className="text-[#22C55E] group-hover:hidden">
                        ✓
                      </span>

                      <span className="hidden text-[#EF4444] group-hover:inline">
                        ×
                      </span>
                    </span>
                  ) : (
                    <span className="invisible text-xl font-bold text-[#4385E8] group-hover:visible group-focus-visible:visible">
                      +
                    </span>
                  )}
                </button>
              );
            })}

            {visibleOptions.length === 0 && (
              <p className="p-3 text-sm text-[#6B7280]">
                No options found.
              </p>
            )}

          </div>
        </div>
      )}
    </div>
  );
}


function SearchIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 3h13l4 4v14H3V3h1Z" />
      <path d="M7 3v7h10V3M7 21v-7h10v7" />
    </svg>
  );
}
