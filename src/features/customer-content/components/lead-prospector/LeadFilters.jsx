
import { useEffect, useRef, useState } from "react";
import {
  initialLeadFilters,
} from "../../utils/leadProspectorFilter";

const inputClass =
  "h-11 w-full min-w-0 rounded-lg border border-[#D1D5DB] bg-white px-3 text-[15px] text-[#111827] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50";

export default function LeadFilters({
  filters,
  options = {},
  onChange,
  searchPlaceholder = "Search Solicitations etc.",
  loadingAgencies = false,
  loadingSetAsides = false,
}) {
  const [showMore, setShowMore] = useState(false);

  const hasActiveFilters = Object.values(filters).some(
    (value) => Boolean(String(value ?? "").trim())
  );

  function updateFilter(key, value) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  function clearFilters() {
    onChange({ ...initialLeadFilters });
  }

  return (
    <section
      aria-label="Lead filters"
      className="@container border-b border-[#E5E7EB] bg-white px-4 py-6 sm:px-8"
    >
      <div className="grid grid-cols-1 items-center gap-4 @min-[640px]:grid-cols-2 @min-[1200px]:grid-cols-[1.2fr_1fr_1fr_auto]">

        {/* Search */}
        <div className="relative min-w-0">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#111827]">
            <SearchIcon />
          </span>

          <input
            type="search"
            aria-label="Search leads"
            placeholder={searchPlaceholder}
            value={filters.search}
            onChange={(event) =>
              updateFilter("search", event.target.value)
            }
            className={`${inputClass} pl-10`}
          />
        </div>

        {/* Agency */}
        <FilterSelect
          label="Select Agencies"
          loadingLabel="Loading Agencies..."
          loading={loadingAgencies}
          value={filters.agency}
          options={options.agencies}
          onChange={(value) =>
            updateFilter("agency", value)
          }
        />

        {/* Set-aside */}
        <FilterSelect
          label="Select Set-Asides"
          loadingLabel="Loading Set-Asides..."
          loading={loadingSetAsides}
          value={filters.setAside}
          options={options.setAsides}
          onChange={(value) =>
            updateFilter("setAside", value)
          }
        />

        {/* Filter action buttons */}
        <div className="flex min-w-0 flex-wrap items-center gap-2 @min-[1200px]:flex-nowrap">

          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={clearFilters}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm font-semibold text-[#374151] shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-[#F9FAFB] disabled:text-[#D1D5DB]"
          >
            <CloseIcon />
            Clear Filters
          </button>

          <button
            type="button"
            aria-expanded={showMore}
            onClick={() => setShowMore((prev) => !prev)}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-[#D1D5DB] px-4 text-sm font-semibold text-[#374151] shadow-md ${
              showMore ? "bg-blue-50" : "bg-white"
            }`}
          >
            <FilterIcon />
            {showMore ? "Less" : "More"}
          </button>

        </div>
      </div>

      {/* Additional filters */}
      {showMore && (
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E5E7EB] pt-5 @min-[640px]:grid-cols-2 @min-[1000px]:grid-cols-3">

          <FilterSelect
            label="All Categories"
            value={filters.category}
            options={options.categories}
            onChange={(value) =>
              updateFilter("category", value)
            }
          />

        </div>
      )}
    </section>
  );
}


function FilterSelect({
  label,
  value,
  options = [],
  onChange,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openUpward, setOpenUpward] = useState(false);

  const dropdownRef = useRef(null);
  const searchRef = useRef(null);
  const triggerRef = useRef(null);

  const normalizedOptions = (options ?? []).map((option) =>
    typeof option === "string"
      ? { value: option, label: option }
      : option
  );

  const selectedOption = normalizedOptions.find(
    (option) => option.value === value
  );

  const selectedLabel =
    selectedOption?.label || value || label;

  const filteredOptions = normalizedOptions.filter(
    (option) =>
      String(option.label ?? "")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setSearch("");
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      searchRef.current?.focus();
    }
  }, [isOpen]);

  function toggleDropdown() {
    if (isOpen) {
      setIsOpen(false);
      setSearch("");
      return;
    }

    const rect =
      triggerRef.current.getBoundingClientRect();

    const spaceBelow =
      window.innerHeight - rect.bottom;

    const spaceAbove = rect.top;

    setOpenUpward(
      spaceBelow < 340 && spaceAbove > spaceBelow
    );

    setSearch("");
    setIsOpen(true);
  }

  function selectOption(optionValue) {
    onChange(
      value === optionValue ? "" : optionValue
    );

    setSearch("");
    searchRef.current?.focus();
  }

  function closeDropdown() {
    setIsOpen(false);
    setSearch("");
    triggerRef.current?.focus();
  }

  return (
    <div
      ref={dropdownRef}
      className="relative w-full min-w-0"
      onKeyDown={(event) => {
        if (event.key === "Escape" && isOpen) {
          event.stopPropagation();
          closeDropdown();
        }
      }}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          setIsOpen(false);
          setSearch("");
        }
      }}
    >
      {/* Dropdown trigger */}
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={isOpen}
        onClick={toggleDropdown}
        className={`${inputClass} flex items-center justify-between gap-3 text-left`}
      >
        <span className="min-w-0 truncate">
          {selectedLabel}
        </span>

        <span className="shrink-0 text-[#9CA3AF]">
          <ChevronIcon />
        </span>
      </button>

      {/* Dropdown panel */}
      {isOpen && (
        <div
          className={`absolute left-0 z-50 w-full rounded-lg border border-[#D1D5DB] bg-white p-2 shadow-lg ${
            openUpward
              ? "bottom-full mb-1"
              : "top-full mt-1"
          }`}
        >
          {/* Search input */}
          <input
            ref={searchRef}
            type="text"
            aria-label={`Search ${label}`}
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            className="mb-2 h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-[15px] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />

          {/* Scrollable options */}
          <div className="max-h-[240px] space-y-1 overflow-y-auto overscroll-contain">

            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const isSelected =
                  value === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      selectOption(option.value)
                    }
                    className={`group flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-[16px] font-semibold leading-6 transition-colors hover:bg-[#EFF7FC] ${
                      isSelected
                        ? "bg-[#EFF7FC] text-[#111827]"
                        : "bg-white text-[#4B5563]"
                    }`}
                  >
                    <span className="min-w-0 break-words">
                      {option.label}
                    </span>

                    {isSelected ? (
                      <span className="shrink-0 text-[#EF4444]">
                        <CloseIcon />
                      </span>
                    ) : (
                      <span className="shrink-0 text-xl font-bold leading-none text-[#3B82F6] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                        +
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-4 text-center text-sm text-gray-500">
                No matching options found.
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

function CloseIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function FilterIcon() {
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
      <path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" />
    </svg>
  );
}
