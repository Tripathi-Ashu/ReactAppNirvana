import { useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";

import {
  refineSearchCategories,
  getRefineSearchOptions,
  createDefaultRefineFilters,
} from "../../utils/refineSearchUtils";

export default function RefineSearch({
  leads = [],
  filters,
  onApply,
  onClose,
}) {
  const [draftFilters, setDraftFilters] = useState(
    () => ({
      ...createDefaultRefineFilters(),
      ...filters,
    })
  );

  const [expandedSections, setExpandedSections] =
    useState(["agency"]);

  const [searchValues, setSearchValues] = useState({});

  // Generate dynamic options and counts
  const options = useMemo(
    () => getRefineSearchOptions(leads),
    [leads]
  );

  // Close drawer using Escape key
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose]);

  // Expand or collapse filter section
  function toggleSection(key) {
    setExpandedSections((previous) =>
      previous.includes(key)
        ? previous.filter((item) => item !== key)
        : [...previous, key]
    );
  }

  // Search within individual filter section
  function handleSearch(key, value) {
    setSearchValues((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // Check whether an option is selected
  function isSelected(key, value) {
    const selectedValues = draftFilters[key];

    return (
      selectedValues == null ||
      selectedValues.includes(value)
    );
  }

  // Select or unselect checkbox
  function toggleOption(key, value) {
    setDraftFilters((previous) => {
      const allValues = (options[key] || []).map(
        (option) => option.value
      );

      const currentValues =
        previous[key] == null
          ? allValues
          : previous[key];

      const nextValues = currentValues.includes(value)
        ? currentValues.filter((item) => item !== value)
        : [...currentValues, value];

      const allSelected =
        allValues.length > 0 &&
        allValues.every((item) =>
          nextValues.includes(item)
        );

      return {
        ...previous,
        [key]: allSelected ? null : nextValues,
      };
    });
  }

  // Restore all refine search filters
  function handleRestoreDefault() {
    setDraftFilters(createDefaultRefineFilters());
    setSearchValues({});
  }

  // Apply selected filters
  function handleApply() {
    onApply(draftFilters);
    onClose();
  }

  return createPortal(
    <aside
      role="dialog"
      aria-label="Refine Search"
      className="fixed bottom-1 left-1 top-1 z-[1000] flex w-[390px] max-w-[calc(100vw-8px)] flex-col overflow-hidden rounded-xl border border-[#D1D5DB] bg-[#E0ECFC] shadow-lg"
    >
      {/* Drawer header */}
      <div className="flex shrink-0 items-center justify-between px-5 py-4">
        <h2 className="text-xl font-medium text-[#111827]">
          Refine Search
        </h2>

        <button
          type="button"
          aria-label="Close refine search"
          onClick={onClose}
          className="flex h-6 w-6 items-center justify-center rounded-full bg-[#374151] text-white transition-colors hover:bg-[#111827]"
        >
          <CloseIcon />
        </button>
      </div>

      {/* Scrollable filter sections */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-4 pb-2">

        {refineSearchCategories.map(({ key, label }) => {
          const isExpanded =
            expandedSections.includes(key);

          const sectionOptions = options[key] || [];

          const search = (
            searchValues[key] || ""
          ).trim().toLowerCase();

          const visibleOptions = sectionOptions.filter(
            (option) =>
              option.label
                .toLowerCase()
                .includes(search)
          );

          return (
            <section
              key={key}
              className="overflow-hidden rounded-xl border border-[#D1D5DB] bg-white shadow-sm"
            >
              {/* Accordion heading */}
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={`refine-section-${key}`}
                onClick={() => toggleSection(key)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
              >
                <span className="text-[15px] font-semibold text-[#111827]">
                  {label}
                </span>

                <ExpandIcon expanded={isExpanded} />
              </button>

              {/* Expanded filter options */}
              {isExpanded && (
                <div
                  id={`refine-section-${key}`}
                  className="px-4 pb-4"
                >
                  {/* Search input */}
                  <input
                    type="search"
                    aria-label={`Search ${label}`}
                    placeholder={`Search ${label}`}
                    value={searchValues[key] || ""}
                    onChange={(event) =>
                      handleSearch(
                        key,
                        event.target.value
                      )
                    }
                    className="mb-3 h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#374151] outline-none placeholder:text-[#6B7280] focus:border-[#3064E8]"
                  />

                  {/* Checkbox options */}
                  <div className="space-y-2.5">
                    {visibleOptions.map((option) => (
                      <label
                        key={option.value}
                        className="flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-[#374151]"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected(
                            key,
                            option.value
                          )}
                          onChange={() =>
                            toggleOption(
                              key,
                              option.value
                            )
                          }
                          className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[#3064E8]"
                        />

                        <span className="min-w-0 break-words">
                          {option.label} ({option.count})
                        </span>
                      </label>
                    ))}

                    {visibleOptions.length === 0 && (
                      <p className="py-3 text-sm text-[#6B7280]">
                        {sectionOptions.length === 0
                          ? "No options available."
                          : "No matching options found."}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Fixed bottom actions */}
      <div className="grid shrink-0 grid-cols-2 gap-3 border-t border-[#D1D5DB] bg-[#E0ECFC] px-4 py-3">
        <button
          type="button"
          onClick={handleRestoreDefault}
          className="rounded-lg border border-[#D1D5DB] bg-white px-3 py-3 text-sm font-semibold text-[#374151] shadow-md transition-colors hover:bg-gray-50"
        >
          Restore Default
        </button>

        <button
          type="button"
          onClick={handleApply}
          className="rounded-lg bg-[#F5C518] px-3 py-3 text-sm font-semibold text-[#111827] shadow-sm transition-colors hover:bg-[#EAB308]"
        >
          Apply
        </button>
      </div>
    </aside>,
    document.body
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
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function ExpandIcon({ expanded }) {
  return (
    <svg
      className="h-6 w-6 shrink-0 text-[#9CA3AF]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />

      <path d="M8 12h8" />

      {!expanded && <path d="M12 8v8" />}
    </svg>
  );
}