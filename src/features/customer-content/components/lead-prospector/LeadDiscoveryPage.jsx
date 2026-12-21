import { useState, useMemo,useEffect } from "react";
import { useSearchParams } from "react-router";
import ExportPopover from "./ExportPopover";
import SaveFilterModal from "./SaveFilterModal";
import { addLeadToWorkspace } from "../../api/leadProspectorApi";
import useLeads from "../../hooks/useLeads";
import RefineSearch from "./RefineSearch";
import { getLeadCardDate } from "../../utils/leadProspectorDates";
 
import {
  createDefaultRefineFilters,
  applyRefineSearchFilters,
} from "../../utils/refineSearchUtils";
import LeadList from "./LeadList";
import LeadPageHeader from "./LeadPageHeader";
import AdvancedLeadFilters from "./AdvancedLeadFilters";
 
import { customerClients } from "../../mocks/customerContent";
 
import {
  advancedFilterCategories,
  createDefaultAdvancedFilters,
  applyAdvancedLeadFilters,
} from "../../utils/advancedLeadFilter";
import {
  getSavedFilters,
  saveLeadFilter,
  deleteSavedFilter,
} from "../../api/savedLeadFilterApi";
export default function LeadDiscoveryPage({
  title,
  breadcrumbLabel,
  fetchFunction,
  defaultCategory = "category",
  categories = advancedFilterCategories,
  searchPlaceholder,
  valuePlaceholder,
}) {
  const [searchParams] = useSearchParams();
 
  const accountCode =
    searchParams.get("accountExternalReferenceCode") || "";
 
  const selectedCustomer = customerClients.find((client) => {
    const clientCode =
      client.accountExternalReferenceCode ||
      client.externalReferenceCode ||
      client.id;
 
    return String(clientCode) === accountCode;
  });
 
  const customerName =
    selectedCustomer?.name || accountCode;
 
  // Fetch leads
  const { leads, loading, error, setLeads } = useLeads(
    fetchFunction,
    accountCode
  );
 
  // Bookmark state
  const [updatingLeadId, setUpdatingLeadId] = useState(null);
  const [actionError, setActionError] = useState("");
 
  // Filter visibility
  const [showFilters, setShowFilters] = useState(true);
  // Refine Search drawer visibility
const [showRefineSearch, setShowRefineSearch] =
  useState(false);
 
// Applied Refine Search filters
const [refineFilters, setRefineFilters] =
  useState(() => createDefaultRefineFilters());
  // Draft filters
  const [draftFilters, setDraftFilters] = useState(() =>
    createDefaultAdvancedFilters(defaultCategory)
  );
 
  // Applied filters
  const [appliedFilters, setAppliedFilters] = useState(() =>
    createDefaultAdvancedFilters(defaultCategory)
  );
 
  // Sorting
  const [sortBy, setSortBy] = useState("relevance");
  const [sortDirection, setSortDirection] = useState("asc");
 
  // Pagination
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(20);
const [showExportPopover, setShowExportPopover] =
  useState(false);
 
const [filtersToSave, setFiltersToSave] =
  useState(null);
const [savedFilters, setSavedFilters] = useState([]);
const [savedFilterError, setSavedFilterError] = useState("");
useEffect(() => {
  setRefineFilters(createDefaultRefineFilters());
  setShowRefineSearch(false);
}, [accountCode, title]);
useEffect(() => {
  let active = true;
 
  setSavedFilters([]);
  setSavedFilterError("");
 
  if (accountCode) {
    getSavedFilters(accountCode, title)
      .then((records) => {
        if (active) setSavedFilters(records);
      })
      .catch((err) => {
        if (active) setSavedFilterError(err.message);
      });
  }
 
  return () => {
    active = false;
  };
}, [accountCode, title]);
  // Filter records
// Apply existing advanced filters
const advancedFilteredLeads = useMemo(
  () =>
    applyAdvancedLeadFilters(leads, {
      ...appliedFilters,
      search: draftFilters.search,
    }),
  [leads, appliedFilters, draftFilters.search]
);
 
// Apply Refine Search filters
const filteredLeads = useMemo(
  () =>
    applyRefineSearchFilters(
      advancedFilteredLeads,
      refineFilters
    ),
  [advancedFilteredLeads, refineFilters]
);
 
  // Sort records
  const sortedLeads = useMemo(() => {
    const records = [...filteredLeads];
 
    if (sortBy === "due-date") {
      const getDueTime = (lead) => {
        const dueDate = getLeadCardDate(lead);
        if (!dueDate) return Infinity;
 
        const time = Date.parse(dueDate);
        return Number.isFinite(time) ? time : Infinity;
      };
 
      records.sort((a, b) => {
        const first = getDueTime(a);
        const second = getDueTime(b);
 
        if (first === second) return 0;
        if (first === Infinity) return 1;
        if (second === Infinity) return -1;
 
        return sortDirection === "asc"
          ? first - second
          : second - first;
      });
    }
 
    return records;
  }, [filteredLeads, sortBy, sortDirection]);
 
  // Calculate pagination
  const totalResults = sortedLeads.length;
 
  const totalPages = Math.max(
    1,
    Math.ceil(totalResults / rowsPerPage)
  );
 
  const currentPage = Math.min(page, totalPages);
 
  const startIndex = (currentPage - 1) * rowsPerPage;
 
  const endIndex = Math.min(
    startIndex + rowsPerPage,
    totalResults
  );
 
  const paginatedLeads = sortedLeads.slice(
    startIndex,
    endIndex
  );
  function handleFilterChange(nextFilters) {
  if (nextFilters.search !== draftFilters.search) {
    setPage(1);
  }
 
  setDraftFilters(nextFilters);
}
  // Apply filters
  function handleApplyFilters(filters) {
    setAppliedFilters(filters);
    setPage(1);
  }
  function handleResetFilters(defaultFilters) {
  setDraftFilters(defaultFilters);
  setAppliedFilters(defaultFilters);
  setPage(1);
}
// Open Refine Search drawer
function handleOpenRefineSearch() {
  setShowRefineSearch(true);
}
 
// Close Refine Search drawer
function handleCloseRefineSearch() {
  setShowRefineSearch(false);
}
 
// Apply Refine Search selections
function handleApplyRefineSearch(filters) {
  setRefineFilters(filters);
  setPage(1);
  setPageInput("");
}
  // Change sorting
  function handleSortChange(event) {
    const nextSortBy = event.target.value;
    setSortBy(nextSortBy);
    if (nextSortBy !== "due-date") {
      setSortDirection("asc");
    }
    setPage(1);
  }
 
  function handleSortDirectionToggle() {
    setSortDirection((direction) =>
      direction === "asc" ? "desc" : "asc"
    );
    setPage(1);
  }
 
  // Change rows per page
  function handleRowsPerPageChange(event) {
    setRowsPerPage(Number(event.target.value));
    setPage(1);
  }
  function handleOpenSaveFilter(filters) {
  setFiltersToSave(filters);
}
 
function handleCloseSaveFilter() {
  setFiltersToSave(null);
}
async function handleSaveFilter(payload) {
  await saveLeadFilter(accountCode, payload);
 
  const records = await getSavedFilters(
    accountCode,
    title
  );
 
  setSavedFilters(records);
  setSavedFilterError("");
}
 
function handleSelectSavedFilter(savedFilter) {
  const nextFilters = structuredClone(savedFilter.filters);
 
  setDraftFilters(nextFilters);
  setAppliedFilters(nextFilters);
  setPage(1);
}
 
async function handleDeleteSavedFilter(filterId) {
  setSavedFilterError("");
 
  try {
    await deleteSavedFilter(
      accountCode,
      title,
      filterId
    );
 
    const records = await getSavedFilters(
      accountCode,
      title
    );
 
    setSavedFilters(records);
  } catch (err) {
    setSavedFilterError(
      err.message || "Unable to delete filter."
    );
  }
}
function handleCloseExportPopover() {
  setShowExportPopover(false);
}
  function handlePageJump() {
  const requestedPage = Number(pageInput);
 
  if (
    pageInput.trim() !== "" &&
    Number.isInteger(requestedPage) &&
    requestedPage >= 1 &&
    requestedPage <= totalPages
  ) {
    setPage(requestedPage);
  }
 
  setPageInput("");
}
  // Add lead to workspace
  async function handleBookmarkLead(lead) {
    if (
      lead.isWorkspaceItem ||
      updatingLeadId !== null
    ) {
      return;
    }
 
    setUpdatingLeadId(lead.id);
    setActionError("");
 
    try {
      const updatedLead = await addLeadToWorkspace(
        accountCode,
        lead.id
      );
 
      setLeads((previousLeads) =>
        previousLeads.map((item) =>
          item.id === updatedLead.id
            ? updatedLead
            : item
        )
      );
    } catch (err) {
      setActionError(
        err.message || "Unable to add lead to workspace."
      );
    } finally {
      setUpdatingLeadId(null);
    }
  }
 
  return (
    <section className="min-h-[calc(100vh-160px)] bg-white">
 
      {/* Page header */}
      <LeadPageHeader
        title={title}
        breadcrumbLabel={breadcrumbLabel || title}
        description="Search for all types of leads in one place."
        customerName={customerName}
        actions={
          <>
            <button
              type="button"
              aria-expanded={showFilters}
              onClick={() =>
                setShowFilters((previous) => !previous)
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#8CA8D1] bg-[#D5E3FA] px-4 py-3 text-sm font-semibold text-[#194582]"
            >
              <SearchFilterIcon />
              Search & Filter
            </button>
 
            <div className="relative">
  <button
    type="button"
    aria-haspopup="dialog"
    aria-expanded={showExportPopover}
    onClick={() =>
      setShowExportPopover(
        (previous) => !previous
      )
    }
    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-5 py-3 text-sm font-semibold text-[#374151] shadow-md hover:bg-slate-50"
  >
    <ExportIcon />
    Export
  </button>
 
  {showExportPopover && (
    <ExportPopover
      totalRecords={totalResults}
      exportEnabled={false}
      onClose={handleCloseExportPopover}
    />
  )}
</div>
          </>
        }
      />
 
      {loading ? (
        <div className="p-10 text-center text-[#6B7280]">
          Loading leads...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="p-10 text-center text-red-600"
        >
          {error}
        </div>
      ) : (
        <>
          {/* Advanced filters */}
          {showFilters && (
          <AdvancedLeadFilters
  leads={leads}
  filters={draftFilters}
  onChange={handleFilterChange}
  onApply={handleApplyFilters}
  onReset={handleResetFilters}
  onSaveFilter={handleOpenSaveFilter}
  categories={categories}
  defaultCategory={defaultCategory}
  searchPlaceholder={searchPlaceholder}
  valuePlaceholder={valuePlaceholder}
  savedFilters={savedFilters}
savedFilterError={savedFilterError}
onSelectSavedFilter={handleSelectSavedFilter}
onDeleteSavedFilter={handleDeleteSavedFilter}
/>
          )}
 
          {/* Results toolbar */}
          <div className="px-4 py-5 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] px-4 py-3">
 
              <p className="text-base font-semibold text-[#4B5563]">
                Found {totalResults} Results
              </p>
 
              <div className="flex flex-wrap items-center gap-3">
 
                <button
  type="button"
  aria-haspopup="dialog"
  aria-expanded={showRefineSearch}
  onClick={handleOpenRefineSearch}
  className={`inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-3 text-sm font-semibold text-[#374151] shadow-sm transition-colors ${
    showRefineSearch
      ? "border-[#E89A7A] ring-2 ring-[#FAD9CA]"
      : "border-[#D1D5DB] hover:bg-slate-50"
  }`}
>
  <RefineIcon />
  Refine Search
</button>
 
                {/* Sorting */}
                <div className="flex items-center overflow-hidden rounded-lg border border-[#D1D5DB] bg-white">
 
                  <span className="border-r border-[#D1D5DB] px-4 py-3 text-sm text-[#6B7280]">
                    Sort:
                  </span>
 
                  <select
                    aria-label="Sort leads"
                    value={sortBy}
                    onChange={handleSortChange}
                    className="bg-white px-4 py-3 text-sm text-[#111827] outline-none"
                  >
                    <option value="relevance">
                      Relevance
                    </option>
 
                    <option value="due-date">
                      Due Date ({sortDirection === "asc" ? "Soonest" : "Latest"})
                    </option>
                  </select>
 
                  {sortBy === "due-date" && (
                    <button
                      type="button"
                      aria-label={
                        sortDirection === "asc"
                          ? "Sort due dates latest first"
                          : "Sort due dates soonest first"
                      }
                      title={
                        sortDirection === "asc"
                          ? "Switch to latest first"
                          : "Switch to soonest first"
                      }
                      onClick={handleSortDirectionToggle}
                      className="flex h-full items-center justify-center border-l border-[#D1D5DB] px-2 text-[#2563EB] hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
                    >
                      <SortDirectionIcon direction={sortDirection} />
                    </button>
                  )}
 
                </div>
              </div>
            </div>
          </div>
 
          {/* Results grid */}
          <div className="bg-[#F8F8F8] px-4 py-6 sm:px-8">
 
            {actionError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                {actionError}
              </div>
            )}
 
            <LeadList
              leads={paginatedLeads}
              showEdit={false}
              layout="discovery"
              maxColumns={4}
              emptyMessage="No leads found."
              onBookmark={handleBookmarkLead}
              updatingLeadId={updatingLeadId}
            />
 
            {/* Pagination */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 py-5 text-sm text-[#6B7280]">
 
              <p>
                Showing {totalResults ? startIndex + 1 : 0}
                {" "}to {endIndex} of {totalResults} results
              </p>
 
              <div className="flex flex-wrap items-center gap-3">
 
                {/* Rows per page */}
                <label className="flex items-center gap-2 text-[#374151]">
                  Rows per page:
 
                  <select
                    value={rowsPerPage}
                    onChange={handleRowsPerPageChange}
                    className="rounded-md bg-transparent px-2 py-2 outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
 
                <span className="h-7 border-l border-[#D1D5DB]" />
 
                {/* Previous page */}
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setPage(currentPage - 1)
                  }
                  className="rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[#111827] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeftIcon />
                </button>
 
                <span>Page</span>
 
                <input
  type="text"
  inputMode="numeric"
  aria-label="Page number"
  value={pageInput || String(currentPage)}
  onFocus={(event) => event.target.select()}
  onChange={(event) => {
    const value = event.target.value;
 
    if (/^\d*$/.test(value)) {
      setPageInput(value);
    }
  }}
  onBlur={handlePageJump}
  onKeyDown={(event) => {
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
  }}
  className="w-14 rounded-md border border-[#D1D5DB] bg-white px-2 py-2 text-center text-[#111827] outline-none focus:border-blue-500"
/>
 
                <span>of {totalPages}</span>
 
                {/* Next page */}
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage(currentPage + 1)
                  }
                  className="rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-[#111827] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRightIcon />
                </button>
 
              </div>
            </div>
 
          </div>
        </>
      )}
      {filtersToSave !== null && (
  <SaveFilterModal
    pageTitle={title}
    filters={filtersToSave}
    saveEnabled={Boolean(accountCode)}
    canManagePeople={false}
    onSave={handleSaveFilter}
    onClose={handleCloseSaveFilter}
  />
)}
{/* Refine Search drawer */}
{showRefineSearch && (
  <RefineSearch
    key={accountCode}
    leads={advancedFilteredLeads}
    filters={refineFilters}
    onApply={handleApplyRefineSearch}
    onClose={handleCloseRefineSearch}
  />
)}
    </section>
  );
}
 
function SearchFilterIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 3v5m0 4v9M12 3v10m0 4v4M19 3v3m0 4v11" />
      <circle cx="5" cy="10" r="2" />
      <circle cx="12" cy="15" r="2" />
      <circle cx="19" cy="8" r="2" />
    </svg>
  );
}
 
function ExportIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 18H6a5 5 0 0 1-1-9.9 7 7 0 0 1 13.5-1.2A5.5 5.5 0 0 1 19 18h-1" />
      <path d="M12 10v11m-4-4 4 4 4-4" />
    </svg>
  );
}
 
function RefineIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 5h18M6 11h12M9 17h6" />
    </svg>
  );
}
 
function ChevronLeftIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}
 
function ChevronRightIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
 
function SortDirectionIcon({ direction }) {
  const soonestFirst = direction === "asc";
 
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="m6 8 4-4 4 4"
        opacity={soonestFirst ? 1 : 0.45}
      />
      <path
        d="m6 12 4 4 4-4"
        opacity={soonestFirst ? 0.45 : 1}
      />
    </svg>
  );
}
 