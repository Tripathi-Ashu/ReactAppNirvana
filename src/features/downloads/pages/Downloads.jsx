import React, { useState, useRef, useEffect, useMemo } from 'react';

// Lightweight inline SVG icon components (no external icon library needed)
const Icons = {
  Search: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  ChevronDown: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  ),
  ChevronUp: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m18 15-6-6-6 6" />
    </svg>
  ),
  X: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  ),
  Download: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  ),
  Trash2: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  ),
  Filter: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  ),
  ChevronsLeft: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m11 17-5-5 5-5" />
      <path d="m18 17-5-5 5-5" />
    </svg>
  ),
  ChevronLeft: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  ),
  ChevronRight: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
  ChevronsRight: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 17 5-5-5-5" />
      <path d="m13 17 5-5-5-5" />
    </svg>
  ),
  CheckCircle2: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  AlertCircle: ({ className = 'w-4 h-4' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" x2="12" y1="8" y2="12" />
      <line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  ),
};

const CLIENTS = [
  'Asponte Technology Inc',
  'Inonde LLC',
  'Nirvana Lab Inc'
];

const INITIAL_EXPORTS = {
  'Asponte Technology Inc': {
    inProgress: [],
    completed: [
      {
        id: 'exp-1',
        fileName: 'agenciesList_export_20261015.xlsx',
        displayName: 'agenciesList_exp...',
        extension: 'XLSX',
        size: '34 KB',
        sourceModule: 'agenciesList',
        exportedBy: 'Portal Admin',
        exportedOn: 'Oct 15, 2026, 09:41 AM',
        displayDate: 'Oct 15, 2026, 09:41 ...',
        records: 100
      }
    ]
  },
  'Inonde LLC': {
    inProgress: [
      {
        id: 'exp-201',
        fileName: 'contracts_summary_20261208.xlsx',
        displayName: 'contracts_summar...',
        extension: 'XLSX',
        size: '128 KB',
        sourceModule: 'contractsList',
        exportedBy: 'Portal Admin',
        exportedOn: 'Dec 08, 2026, 03:30 PM',
        displayDate: 'Dec 08, 2026, 03:30 ...',
        records: 450,
        progress: 68
      }
    ],
    completed: [
      {
        id: 'exp-202',
        fileName: 'vendors_directory_20261120.xlsx',
        displayName: 'vendors_director...',
        extension: 'XLSX',
        size: '92 KB',
        sourceModule: 'vendorsList',
        exportedBy: 'Sarah Jenkins',
        exportedOn: 'Nov 20, 2026, 02:15 PM',
        displayDate: 'Nov 20, 2026, 02:15 ...',
        records: 312
      }
    ]
  },
  'Nirvana Lab Inc': {
    inProgress: [],
    completed: [
      {
        id: 'exp-301',
        fileName: 'opportunities_q4_20261201.csv',
        displayName: 'opportunities_q4...',
        extension: 'CSV',
        size: '215 KB',
        sourceModule: 'opportunities',
        exportedBy: 'Portal Admin',
        exportedOn: 'Dec 01, 2026, 11:10 AM',
        displayDate: 'Dec 01, 2026, 11:10 ...',
        records: 840
      }
    ]
  }
};

const EmptyResultsIllustration = () => (
  <svg
    width="136"
    height="128"
    viewBox="0 0 136 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
  >
    <path
      d="M68 12C101 8 126 32 124 66C122 98 94 118 62 116C28 114 8 92 10 60C12 28 36 16 68 12Z"
      fill="#EDF4FE"
    />
    <path
      d="M42 28H88L98 38V98C98 101.314 95.3137 104 92 104H42C38.6863 104 36 101.314 36 98V34C36 30.6863 38.6863 28 42 28Z"
      fill="#FFFFFF"
      stroke="#E2E8F0"
      strokeWidth="2"
    />
    <path
      d="M88 28V38H98"
      fill="#E2E8F0"
      stroke="#CBD5E1"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="48" cy="48" r="4" fill="#2563EB" />
    <rect x="57" y="45" width="24" height="3" rx="1.5" fill="#2563EB" />
    <rect x="57" y="50" width="30" height="2.5" rx="1.25" fill="#3B82F6" />

    <circle cx="48" cy="65" r="4" fill="#2563EB" />
    <rect x="57" y="63.5" width="26" height="3" rx="1.5" fill="#E2E8F0" />

    <circle cx="48" cy="82" r="4" fill="#2563EB" />
    <rect x="57" y="79" width="22" height="3" rx="1.5" fill="#CBD5E1" />
    <rect x="57" y="84" width="28" height="2.5" rx="1.25" fill="#CBD5E1" />

    <circle cx="91" cy="88" r="12.5" fill="#7FB1F9" />
    <path
      d="M102 97L117 106.5"
      stroke="#2D2A3E"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  </svg>
);

const FileBadge = ({ ext = 'XLSX' }) => (
  <span
    className={`inline-flex items-center justify-center rounded-[3px] px-1 py-0.5 text-[9px] font-bold tracking-tight text-white shadow-xs ${
      ext === 'CSV' ? 'bg-[#0284C7]' : 'bg-[#1D6F42]'
    }`}
  >
    {ext}
  </span>
);

export default function App() {
  const [selectedClient, setSelectedClient] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [activeTab, setActiveTab] = useState('inProgress');
  const [exportsData, setExportsData] = useState(INITIAL_EXPORTS);

  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [jumpToInput, setJumpToInput] = useState('1');

  const [activeFilterRowId, setActiveFilterRowId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const dropdownRef = useRef(null);

  useEffect(() => {
    // Inject Google Fonts Inter stylesheet into document.head
    const fontLinkId = 'govcon360-inter-font';
    if (!document.getElementById(fontLinkId)) {
      const link = document.createElement('link');
      link.id = fontLinkId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }

    // Apply Inter, sans-serif directly on body as a fallback
    document.body.style.fontFamily = "'Inter', sans-serif";
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredClients = useMemo(() => {
    const query = clientSearch.trim().toLowerCase();
    if (!query || query === selectedClient.toLowerCase()) return CLIENTS;
    return CLIENTS.filter((c) => c.toLowerCase().includes(query));
  }, [clientSearch, selectedClient]);

  const handleSelectClient = (client) => {
    setSelectedClient(client);
    setClientSearch(client);
    setDropdownOpen(false);
    setActiveTab('inProgress');
    setCurrentPage(1);
    setJumpToInput('1');
    setActiveFilterRowId(null);
  };

  const handleClearClient = () => {
    setSelectedClient('');
    setClientSearch('');
    setDropdownOpen(false);
    setActiveFilterRowId(null);
  };

  const currentRows = useMemo(() => {
    if (!selectedClient || !exportsData[selectedClient]) return [];
    return exportsData[selectedClient][activeTab] || [];
  }, [selectedClient, exportsData, activeTab]);

  const totalEntries = currentRows.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return currentRows.slice(start, start + pageSize);
  }, [currentRows, safePage, pageSize]);

  const handlePageChange = (page) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    setJumpToInput(String(clamped));
  };

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(jumpToInput, 10);
    if (!isNaN(parsed)) {
      handlePageChange(parsed);
    } else {
      setJumpToInput(String(safePage));
    }
  };

  const handleDownload = (item) => {
    const csvContent = [
      ['Record ID', 'Source Module', 'Client', 'Exported By', 'Exported On'].join(','),
      ...Array.from({ length: Math.min(item.records, 15) }, (_, idx) =>
        [
          idx + 1,
          item.sourceModule,
          `"${selectedClient}"`,
          `"${item.exportedBy}"`,
          `"${item.exportedOn}"`
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', item.fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Downloading ${item.fileName}`);
  };

  const confirmDelete = () => {
    if (!deleteTarget || !selectedClient) return;
    setExportsData((prev) => ({
      ...prev,
      [selectedClient]: {
        ...prev[selectedClient],
        [activeTab]: prev[selectedClient][activeTab].filter(
          (row) => row.id !== deleteTarget.id
        )
      }
    }));
    showToast(`Deleted ${deleteTarget.fileName}`, 'info');
    setDeleteTarget(null);
  };

  return (
    <div
      className="downloads-portal-root min-h-screen bg-white px-5 py-6 sm:px-7"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      {/* Enforce Inter sans-serif across every element, input, select, button, and table */}
      <style>{`
        .downloads-portal-root,
        .downloads-portal-root *,
        .downloads-portal-root input,
        .downloads-portal-root button,
        .downloads-portal-root select,
        .downloads-portal-root table,
        .downloads-portal-root th,
        .downloads-portal-root td {
          font-family: 'Inter', sans-serif !important;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }

        .downloads-page-title {
          font-size: 30px;
          line-height: 40px;
          font-weight: 700;
          color: #181D27;
          letter-spacing: -0.02em;
        }

        .downloads-page-subtitle {
          font-size: 16px;
          line-height: 24px;
          font-weight: 400;
          color: #475467;
        }

        .client-selector-label {
          font-size: 14px;
          line-height: 17px;
          font-weight: 600;
          color: #344054;
        }

        .client-combobox-input {
          height: 42.67px;
          padding: 0px 6px;
          font-size: 16px;
          line-height: 24px;
          font-weight: 400;
          color: #181D27;
        }

        .client-combobox-input::placeholder {
          color: #667085;
          opacity: 1;
        }

        .empty-state.client-selector-empty {
          max-width: 400px;
          margin: 0 auto;
          padding: 32px 0px;
          text-align: center;
          font-size: 16px;
          line-height: 24px;
          font-weight: 400;
          color: #667085;
        }
      `}</style>

      {/* Page Title */}
      <h1 className="downloads-page-title">
        Downloads / Exports
      </h1>
      <div className="downloads-page-subtitle mt-1">
        A centeralised location to access your exported data and downloaded files.
      </div>

      {/* Client List Selector */}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <label
          htmlFor="client-search-input"
          className="client-selector-label"
        >
          Client List
        </label>

        <div ref={dropdownRef} className="relative w-full max-w-[465px]">
          <div
            onClick={() => setDropdownOpen(true)}
            className={`flex items-center rounded-[10px] border bg-white px-3 transition-all ${
              dropdownOpen
                ? 'border-[#2563EB] ring-2 ring-[#2563EB]/25'
                : 'border-[#D0D5DD] hover:border-[#98A2B3]'
            }`}
          >
            <Icons.Search className="h-[18px] w-[18px] shrink-0 text-[#667085]" />
            <input
              id="client-search-input"
              name="client-search"
              type="text"
              value={clientSearch}
              autoComplete="off"
              spellCheck={false}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setClientSearch(e.target.value);
                setDropdownOpen(true);
                if (e.target.value === '') {
                  setSelectedClient('');
                }
              }}
              placeholder="Search or select a client..."
              className="client-combobox-input w-full bg-transparent focus:outline-none"
            />
            {selectedClient ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClearClient();
                }}
                className="rounded-full p-1 text-[#667085] hover:bg-gray-100 hover:text-[#181D27]"
                aria-label="Clear selected client"
              >
                <Icons.X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDropdownOpen((prev) => !prev);
                }}
                className="p-1 text-[#667085]"
                aria-label="Toggle client list"
              >
                {dropdownOpen ? (
                  <Icons.ChevronUp className="h-4 w-4" />
                ) : (
                  <Icons.ChevronDown className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {dropdownOpen && (
            <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-[10px] border border-[#E4E7EC] bg-white py-2 shadow-[0_10px_25px_-5px_rgba(16,24,40,0.12)]">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => {
                  const isSelected = client === selectedClient;
                  return (
                    <button
                      key={client}
                      type="button"
                      onClick={() => handleSelectClient(client)}
                      className={`block w-full px-4 py-3 text-left text-[15px] leading-[22px] transition-colors ${
                        isSelected
                          ? 'bg-[#EFF6FF] font-medium text-[#2563EB]'
                          : 'font-normal text-[#181D27] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      {client}
                    </button>
                  );
                })
              ) : (
                <div className="px-4 py-3 text-[14px] text-[#667085]">
                  No matching clients found
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Initial State vs Client Selected */}
      {!selectedClient ? (
        <div className="empty-state client-selector-empty mt-4">
          Select a client to view results.
        </div>
      ) : (
        <div className="mt-6">
          {/* Tabs */}
          <div className="flex items-center gap-7 border-b border-[#E4E7EC]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('inProgress');
                setCurrentPage(1);
                setJumpToInput('1');
              }}
              className={`relative pb-2.5 text-[14.5px] font-semibold transition-colors ${
                activeTab === 'inProgress'
                  ? 'text-[#2563EB]'
                  : 'text-[#475467] hover:text-[#181D27]'
              }`}
            >
              In Progress
              {activeTab === 'inProgress' && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563EB]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('completed');
                setCurrentPage(1);
                setJumpToInput('1');
              }}
              className={`relative pb-2.5 text-[14.5px] font-semibold transition-colors ${
                activeTab === 'completed'
                  ? 'text-[#2563EB]'
                  : 'text-[#475467] hover:text-[#181D27]'
              }`}
            >
              Completed
              {activeTab === 'completed' && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#2563EB]" />
              )}
            </button>
          </div>

          {/* Empty State vs Data Table */}
          {totalEntries === 0 ? (
            <div className="mt-0.5 overflow-x-auto rounded-b-[4px] border border-[#E4E7EC]">
              <div className="grid min-w-[780px] grid-cols-7 bg-[#DCEBFE] px-4 py-3 text-[14px] font-bold text-[#181D27]">
                <div>Actions</div>
                <div>File Name</div>
                <div>Size</div>
                <div>Source/Module</div>
                <div>Exported By</div>
                <div>Exported On</div>
                <div>Records/Items</div>
              </div>

              <div className="flex flex-col items-center justify-center bg-white px-4 py-12 sm:flex-row sm:gap-7">
                <EmptyResultsIllustration />
                <div className="mt-4 text-center sm:mt-0 sm:text-left">
                  <h2 className="text-[26px] sm:text-[28px] font-bold tracking-tight text-[#181D27]">
                    No results were found
                  </h2>
                  <p className="mt-1 text-[15px] text-[#667085]">
                    No data found based on your selection or keywords
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3">
              {/* Top Pagination Bar */}
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[#344054]">
                <div>
                  Showing {(safePage - 1) * pageSize + 1} to{' '}
                  {Math.min(safePage * pageSize, totalEntries)} of {totalEntries}{' '}
                  entries
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handlePageChange(1)}
                    disabled={safePage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                    title="First page"
                  >
                    <Icons.ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                    title="Previous page"
                  >
                    <Icons.ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => handlePageChange(page)}
                        className={`flex h-7 min-w-[28px] items-center justify-center rounded px-2 text-[13px] font-medium ${
                          page === safePage
                            ? 'bg-[#DCEBFE] text-[#2563EB]'
                            : 'text-[#475467] hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                    title="Next page"
                  >
                    <Icons.ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={safePage === totalPages}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                    title="Last page"
                  >
                    <Icons.ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto border border-[#E4E7EC]">
                <table className="w-full min-w-[880px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#DCEBFE] text-[14px] font-bold text-[#181D27]">
                      <th className="px-4 py-3">Actions</th>
                      <th className="px-4 py-3">File Name</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Source/Module</th>
                      <th className="px-4 py-3">Exported By</th>
                      <th className="px-4 py-3">Exported On</th>
                      <th className="px-4 py-3 text-center">Records/Items</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] bg-white text-[14px] text-[#181D27]">
                    {paginatedRows.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-[#F9FAFB]"
                      >
                        {/* Actions */}
                        <td className="relative px-4 py-2.5">
                          <div className="flex items-center gap-3 text-[#181D27]">
                            <button
                              type="button"
                              onClick={() => handleDownload(row)}
                              disabled={activeTab === 'inProgress'}
                              title={
                                activeTab === 'inProgress'
                                  ? 'Export still in progress'
                                  : `Download ${row.fileName}`
                              }
                              className="rounded p-1 hover:bg-[#EFF6FF] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Icons.Download className="h-[18px] w-[18px]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(row)}
                              title="Delete export"
                              className="rounded p-1 hover:bg-red-50 hover:text-red-600"
                            >
                              <Icons.Trash2 className="h-[18px] w-[18px]" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setActiveFilterRowId((prev) =>
                                  prev === row.id ? null : row.id
                                )
                              }
                              title="View applied export filters"
                              className={`rounded p-1 hover:bg-[#EFF6FF] hover:text-[#2563EB] ${
                                activeFilterRowId === row.id
                                  ? 'bg-[#EFF6FF] text-[#2563EB]'
                                  : ''
                              }`}
                            >
                              <Icons.Filter className="h-[18px] w-[18px]" />
                            </button>
                          </div>

                          {activeFilterRowId === row.id && (
                            <div className="absolute left-4 top-11 z-20 w-64 rounded-lg border border-[#E4E7EC] bg-white p-3 text-xs shadow-lg">
                              <div className="flex items-center justify-between border-b border-gray-100 pb-1.5 font-semibold text-[#181D27]">
                                <span>Export Criteria</span>
                                <button
                                  type="button"
                                  onClick={() => setActiveFilterRowId(null)}
                                  className="text-gray-400 hover:text-gray-700"
                                >
                                  <Icons.X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <div className="mt-2 space-y-1 text-[#475467]">
                                <p>
                                  <span className="font-medium text-[#181D27]">
                                    Client:
                                  </span>{' '}
                                  {selectedClient}
                                </p>
                                <p>
                                  <span className="font-medium text-[#181D27]">
                                    Module:
                                  </span>{' '}
                                  {row.sourceModule}
                                </p>
                                <p>
                                  <span className="font-medium text-[#181D27]">
                                    Format:
                                  </span>{' '}
                                  {row.extension}
                                </p>
                                <p>
                                  <span className="font-medium text-[#181D27]">
                                    Records:
                                  </span>{' '}
                                  {row.records}
                                </p>
                              </div>
                            </div>
                          )}
                        </td>

                        {/* File Name */}
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <FileBadge ext={row.extension} />
                            <span
                              title={row.fileName}
                              className="max-w-[165px] truncate text-[#181D27]"
                            >
                              {row.displayName}
                            </span>
                          </div>
                          {activeTab === 'inProgress' && (
                            <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-gray-200">
                              <div
                                className="h-full bg-[#2563EB]"
                                style={{ width: `${row.progress || 50}%` }}
                              />
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-2.5">{row.size}</td>
                        <td className="px-4 py-2.5">{row.sourceModule}</td>
                        <td className="px-4 py-2.5">{row.exportedBy}</td>
                        <td className="px-4 py-2.5" title={row.exportedOn}>
                          {row.displayDate}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          {row.records}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bottom Pagination Bar */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-[#344054]">
                <div className="flex items-center gap-2">
                  <span>Show:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                      setJumpToInput('1');
                    }}
                    className="h-8 rounded border border-[#D0D5DD] bg-white px-2.5 text-[13.5px] text-[#181D27] focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span>Entries</span>
                </div>

                <form
                  onSubmit={handleJumpSubmit}
                  className="flex items-center gap-2"
                >
                  <span>Jump To:</span>
                  <div className="flex items-center overflow-hidden rounded border border-[#D0D5DD]">
                    <input
                      type="text"
                      value={jumpToInput}
                      onChange={(e) => setJumpToInput(e.target.value)}
                      className="h-8 w-12 px-2.5 text-[13.5px] text-[#181D27] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="flex h-8 items-center gap-1 border-l border-[#D0D5DD] bg-[#F9FAFB] px-2.5 text-[13px] font-medium text-[#181D27] hover:bg-gray-100"
                    >
                      Go
                      <Icons.ChevronsRight className="h-3.5 w-3.5 text-[#667085]" />
                    </button>
                  </div>
                </form>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handlePageChange(1)}
                    disabled={safePage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Icons.ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Icons.ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => handlePageChange(page)}
                        className={`flex h-7 min-w-[28px] items-center justify-center rounded px-2 text-[13px] font-medium ${
                          page === safePage
                            ? 'bg-[#DCEBFE] text-[#2563EB]'
                            : 'text-[#475467] hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Icons.ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={safePage === totalPages}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#667085] hover:bg-gray-100 disabled:opacity-40"
                  >
                    <Icons.ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-[#181D27]">
              Delete Exported File
            </h3>
            <p className="mt-2 text-sm text-[#475467]">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-[#181D27]">
                {deleteTarget.fileName}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg bg-[#181D27] px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast.type === 'success' ? (
            <Icons.CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <Icons.AlertCircle className="h-4 w-4 text-blue-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}