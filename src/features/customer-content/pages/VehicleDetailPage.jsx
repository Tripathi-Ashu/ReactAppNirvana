import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { fetchVehicleDetail, unwrapMarketIntelRecord } from "../api/marketIntelApi";
 
const OVERVIEW_SECTIONS = [
  { id: "key-details", label: "Key Details" },
  { id: "spend-by-agencies", label: "Spend by Agencies" },
  { id: "classifications", label: "Classifications" },
];
 
const SECONDARY_TABS = [
  { id: "prime-awardees", label: "Prime Awardees" },
  { id: "task-orders", label: "Task Orders" },
];
 
const AGENCY_SPEND_SCALE_MAX = 10_000_000; // $10.0M baseline scale
 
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
  if (value === null || value === undefined || value === "" || Number.isNaN(num)) {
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
        return { code: String(code).trim(), description: String(description).trim() };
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
 
export default function VehicleDetailPage() {
  const { contractKey: routeContractKey, vehicleKey: routeVehicleKey, id: routeId } =
    useParams();
  const contractKey = routeContractKey || routeVehicleKey || routeId;
  const navigate = useNavigate();
  const location = useLocation();
 
  const [vehicle, setVehicle] = useState(() => location.state?.vehicle ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [activeSection, setActiveSection] = useState("key-details");
 
  useEffect(() => {
    if (!contractKey) {
      Promise.resolve().then(() => {
        setError("Contract Key is required");
        setLoading(false);
      });
      return;
    }
 
    const controller = new AbortController();
    const listRecord = location.state?.vehicle ?? null;
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      if (listRecord) setVehicle(listRecord);
      setLoading(!listRecord);
      setError("");
      setActiveTab("overview");
      setActiveSection("key-details");
    });
 
    fetchVehicleDetail(contractKey, controller.signal)
      .then((data) => {
        const details = unwrapMarketIntelRecord(data, contractKey);
        const populatedDetails = Object.fromEntries(
          Object.entries(details).filter(([, value]) => value !== null && value !== undefined && value !== "")
        );
        setVehicle({ ...(listRecord ?? {}), ...populatedDetails });
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          if (!listRecord) setError(err.message || "Unable to load vehicle details.");
          setLoading(false);
        }
      });
 
    return () => controller.abort();
  }, [contractKey, location.state]);
 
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
      vehicle.contractSubtitle ||
      vehicle.subtitle ||
      `(${key})`;
 
    const rawStatus =
      vehicle.status ||
      (typeof vehicle.active === "boolean"
        ? vehicle.active
          ? "Active"
          : "Inactive"
        : "Active");
    const isActiveStatus = String(rawStatus).toLowerCase() === "active";
 
    const vehicleType =
      vehicle.vehicleType ||
      vehicle.contractType ||
      `(${key})`;
 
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
      vehicle.issueDate ||
      vehicle.startDate ||
      vehicle.effectiveDate ||
      "";
 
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
    };
  }, [vehicle, contractKey]);
 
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
 
  const isOverviewActive = activeTab === "overview";
 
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
 
      {/* Main Content Area */}
      <main className="max-w-[1440px] flex-1 px-6 pb-16 lg:px-9">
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
                              ? Math.min(100, Math.max(1, Number(rawPct.toFixed(2))))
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
 
            {/* Placeholder views for Prime Awardees & Task Orders (to be built next) */}
            {activeTab === "prime-awardees" && (
              <section className="mt-2">
                <h2 className="mb-3 text-lg font-bold text-[#111827]">
                  Prime Awardees
                </h2>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-600 shadow-2xs">
                  Prime Awardees view ready for integration.
                </div>
              </section>
            )}
 
            {activeTab === "task-orders" && (
              <section className="mt-2">
                <h2 className="mb-3 text-lg font-bold text-[#111827]">
                  Task Orders
                </h2>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-600 shadow-2xs">
                  Task Orders view ready for integration.
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
 
function ClassificationGroup({ title, items }) {
  return (
    <div>
      <h3 className="mb-2.5 text-sm font-medium text-slate-700">{title}</h3>
      {items.length > 0 ? (
        <ul className="space-y-2.5">
          {items.map((item, idx) => (
            <li key={`${item.code}-${idx}`} className="flex items-center gap-3">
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
 
