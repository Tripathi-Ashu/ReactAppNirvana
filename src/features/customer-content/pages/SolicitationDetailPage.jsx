import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { fetchSolicitationDetail, unwrapMarketIntelRecord } from "../api/marketIntelApi";
 
const SIDEBAR_SECTIONS = [
  { id: "agency-information", label: "Agency Information", icon: "agency" },
  { id: "classifications", label: "Classifications", icon: "classifications" },
  { id: "description", label: "Description", icon: "description" },
  { id: "contact-information", label: "Contact Information", icon: "contact" },
  { id: "links-attachments", label: "Links & Attachments", icon: "attachments" },
  { id: "history", label: "History", icon: "history" },
];
 
function formatDateTime(dateStr) {
  if (!dateStr) return "--";
  const raw = String(dateStr).trim();
  if (!raw) return "--";
 
  if (/[A-Za-z]{3}\s+\d{1,2},\s+\d{4}/.test(raw)) {
    return raw;
  }
 
  // Check if the API string already includes a timezone offset (Z or +/-HH:MM)
  const hasExplicitOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const isoInput = raw.includes("T") ? raw : `${raw}T00:00:00`;
 
  let parsed;
  if (hasExplicitOffset) {
    parsed = new Date(isoInput);
  } else {
    // Treat naive API timestamps as US Eastern Time so wall-clock hours don't shift from local timezone
    const baseUtc = new Date(`${isoInput}Z`);
    if (Number.isNaN(baseUtc.getTime())) return raw;
 
    const tzPart = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      timeZoneName: "shortOffset",
    })
      .formatToParts(baseUtc)
      .find((p) => p.type === "timeZoneName")?.value;
 
    const match = tzPart?.match(/GMT([+-]\d{1,2})(?::(\d{2}))?/);
    const offset = match
      ? `${match[1][0]}${match[1].slice(1).padStart(2, "0")}:${match[2] || "00"}`
      : "-04:00";
 
    parsed = new Date(`${isoInput}${offset}`);
  }
 
  if (Number.isNaN(parsed.getTime())) return raw;
 
  return parsed.toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}
 
function formatHistoryDateTime(dateStr) {
  if (!dateStr) return "--";
  const raw = String(dateStr).trim();
  if (!raw) return "--";
 
  const parsed = new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return raw;
 
  const datePart = parsed.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
 
  return `${datePart}, ${timePart}`;
}
 
function joinParts(parts, separator = ", ") {
  return parts
    .map((p) => (p != null ? String(p).trim() : ""))
    .filter(Boolean)
    .join(separator);
}
 
export default function SolicitationDetailPage() {
  const {
    solicitationNumber: routeSolicitationNumber,
    solicitationId: routeSolicitationId,
    id: routeId,
  } = useParams();
  const solicitationNumber =
    routeSolicitationNumber || routeSolicitationId || routeId;
  const navigate = useNavigate();
  const location = useLocation();
 
  const [solicitation, setSolicitation] = useState(() => location.state?.solicitation ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("solicitation-overview");
 
  useEffect(() => {
    if (!solicitationNumber) {
      Promise.resolve().then(() => {
        setError("Solicitation Number is required");
        setLoading(false);
      });
      return;
    }
 
    const controller = new AbortController();
    const listRecord = location.state?.solicitation ?? null;
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      if (listRecord) setSolicitation(listRecord);
      setLoading(!listRecord);
      setError("");
      setActiveNav("solicitation-overview");
    });
 
    fetchSolicitationDetail(solicitationNumber, controller.signal)
      .then((data) => {
        const details = unwrapMarketIntelRecord(data, solicitationNumber);
        const populatedDetails = Object.fromEntries(
          Object.entries(details).filter(([, value]) => value !== null && value !== undefined && value !== "")
        );
        setSolicitation({ ...(listRecord ?? {}), ...populatedDetails });
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          if (!listRecord) setError(err.message || "Unable to load solicitation details.");
          setLoading(false);
        }
      });
 
    return () => controller.abort();
  }, [solicitationNumber, location.state]);
 
  useEffect(() => {
    if (!solicitation) return;
 
    const handleScroll = () => {
      if (window.scrollY < 120) {
        setActiveNav("solicitation-overview");
        return;
      }
 
      for (let i = SIDEBAR_SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(SIDEBAR_SECTIONS[i].id);
        if (el && el.getBoundingClientRect().top <= 190) {
          setActiveNav(SIDEBAR_SECTIONS[i].id);
          return;
        }
      }
 
      setActiveNav("solicitation-overview");
    };
 
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [solicitation]);
 
  const normalized = useMemo(() => {
    if (!solicitation) return null;
 
    const solNum = solicitation.solicitationNumber || solicitationNumber;
 
    const solType =
      solicitation.solicitationType ||
      solicitation.noticeType ||
      solicitation.type ||
      "Solicitation";
 
    const isActiveFlag =
      solicitation.active === true ||
      ["yes", "true", "active"].includes(
        String(solicitation.active ?? "").trim().toLowerCase()
      );
 
    const rawStatus =
      solicitation.status || (isActiveFlag ? "Active" : "Inactive");
    const isActiveStatus = String(rawStatus).trim().toLowerCase() === "active";
 
    const summarySubtitle =
      solicitation.solicitationTitle ||
      solicitation.title ||
      solicitation.shortDescription ||
      "";
 
    const naicsText =
      solicitation.naics ||
      joinParts(
        [solicitation.naicsCode, solicitation.naicsDescription],
        " - "
      ) ||
      "--";
 
    const pscText =
      solicitation.psc ||
      joinParts([solicitation.pscCode, solicitation.pscDescription], " - ") ||
      "--";
 
    const setAsideText =
      solicitation.setAside ||
      solicitation.setAsideDescription ||
      solicitation.typeOfSetAside ||
      "--";
 
    const placeOfPerformanceText =
      solicitation.placeOfPerformance ||
      joinParts([
        solicitation.popStreetAddress,
        solicitation.popCity,
        solicitation.popState,
        solicitation.popZip,
        solicitation.popCountry,
      ]) ||
      "--";
 
    const primaryContact =
      solicitation.primaryPointOfContact ||
      solicitation.primaryContact ||
      (Array.isArray(solicitation.pointOfContacts)
        ? solicitation.pointOfContacts[0]
        : null) ||
      {};
 
    const contactHeaderLine =
      solicitation.primaryContactSummary ||
      joinParts(
        [
          primaryContact.fullName ||
            primaryContact.name ||
            solicitation.primaryContactFullName ||
            solicitation.primaryContactName,
          primaryContact.title || solicitation.primaryContactTitle,
        ],
        ", "
      ) ||
      "--";
 
    const contactEmail =
      primaryContact.email || solicitation.primaryContactEmail || "--";
    const contactPhone =
      primaryContact.phone || solicitation.primaryContactPhone || "--";
 
    const contractingOfficeAddress =
      solicitation.contractingOfficeAddress ||
      joinParts([
        solicitation.officeCity,
        solicitation.officeState,
        solicitation.officeZip,
        solicitation.officeCountry,
      ]) ||
      "--";
 
    const rawLinks = Array.isArray(solicitation.links)
      ? solicitation.links
      : Array.isArray(solicitation.solicitationLinks)
        ? solicitation.solicitationLinks
        : [solicitation.link, solicitation.additionalInfoLink].filter(Boolean);
 
    const links = rawLinks.map((item, idx) =>
      typeof item === "string"
        ? {
            id: idx,
            label: "See Solicitation",
            url: item,
            updatedDate: solicitation.postedDate || "",
          }
        : {
            id: item.id ?? idx,
            label: item.label || item.title || item.name || "See Solicitation",
            url: item.url || item.href || item.link || "#",
            updatedDate:
              item.updatedDate ||
              item.lastModifiedDate ||
              item.date ||
              solicitation.postedDate ||
              "",
          }
    );
 
    const rawAttachments = Array.isArray(solicitation.attachments)
      ? solicitation.attachments
      : Array.isArray(solicitation.resourceLinks)
        ? solicitation.resourceLinks
        : [];
 
    const attachments = rawAttachments.map((item, idx) =>
      typeof item === "string"
        ? {
            id: idx,
            name: item.split("/").pop() || `Attachment ${idx + 1}`,
            url: item,
            updatedDate: "",
          }
        : {
            id: item.id ?? idx,
            name:
              item.name ||
              item.fileName ||
              item.title ||
              `Attachment ${idx + 1}`,
            url: item.url || item.downloadUrl || item.href || "#",
            updatedDate: item.updatedDate || item.postedDate || "",
          }
    );
 
    const rawHistory = Array.isArray(solicitation.history)
      ? solicitation.history
      : Array.isArray(solicitation.historyEvents)
        ? solicitation.historyEvents
        : [];
 
    const mappedHistory = rawHistory.map((item, idx) => ({
      id: item.id ?? idx,
      timestamp:
        item.timestamp || item.actionDate || item.date || item.createdAt || "",
      label:
        item.label ||
        item.title ||
        item.action ||
        item.description ||
        "Solicitation Submitted",
      url: item.url || item.link || "",
    }));
 
    const history =
      mappedHistory.length > 0
        ? mappedHistory
        : [
            {
              id: "default-posted",
              timestamp:
                solicitation.postedDate ||
                solicitation.publishDate ||
                solicitation.createdDate ||
                "",
              label: "Solicitation Submitted",
              url: "",
            },
          ];
 
    return {
      topOfficeName:
        solicitation.topOfficeName ||
        solicitation.topLevelAgency ||
        solicitation.topLevelAgencyName ||
        "--",
      solicitationNumber: solNum,
      solicitationType: solType,
      statusLabel: rawStatus,
      isActiveStatus,
      summarySubtitle,
      postedDate:
        solicitation.postedDate ||
        solicitation.publishDate ||
        solicitation.createdDate ||
        "",
      responseDueDate:
        solicitation.responseDueDate ||
        solicitation.responseDeadLine ||
        solicitation.dueDate ||
        "",
      agencyName:
        solicitation.agencyName ||
        solicitation.awardingAgencyName ||
        solicitation.departmentName ||
        "--",
      topLevelAgency:
        solicitation.topLevelAgency ||
        solicitation.topLevelAgencyName ||
        solicitation.departmentName ||
        solicitation.agencyName ||
        "--",
      office:
        solicitation.office ||
        solicitation.officeName ||
        solicitation.awardingOfficeName ||
        "--",
      naics: naicsText,
      psc: pscText,
      setAside: setAsideText,
      placeOfPerformance: placeOfPerformanceText,
      description:
        solicitation.description ||
        solicitation.fullDescription ||
        solicitation.detailedDescription ||
        "--",
      contactHeaderLine,
      contactEmail,
      contactPhone,
      contractingOfficeAddress,
      links,
      attachments,
      history,
    };
  }, [solicitation, solicitationNumber]);
 
  const goToSolicitationsList = () => {
    navigate({ pathname: "..", search: location.search }, { relative: "path" });
  };
 
  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      goToSolicitationsList();
    }
  };
 
  const scrollToSection = (sectionId) => {
    setActiveNav(sectionId);
    if (sectionId === "solicitation-overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };
 
  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col bg-white text-slate-800 lg:flex-row">
      {/* Left Light-Blue Sidebar Rail */}
      <div className="w-full shrink-0 border-b border-blue-100/80 bg-[#e2ecfc] lg:w-64 lg:border-b-0 lg:border-r">
        <aside className="flex flex-col px-3.5 py-4 lg:sticky lg:top-0 lg:max-h-screen lg:overflow-y-auto">
          {/* White Floating Navigation Card */}
          <div className="rounded-2xl bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
            <span className="mb-2.5 inline-block rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600">
              On the same page
            </span>
 
            <button
              type="button"
              onClick={() => scrollToSection("solicitation-overview")}
              className={`mb-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition ${
                activeNav === "solicitation-overview"
                  ? "bg-[#ffd426] font-semibold text-slate-900 shadow-2xs"
                  : "font-medium text-slate-700 hover:bg-slate-100/80"
              }`}
            >
              <span className="text-sm font-bold leading-none">›</span>
              <span>Solicitation Overview</span>
            </button>
 
            <nav
              className="flex flex-col gap-1"
              aria-label="Solicitation sections"
            >
              {SIDEBAR_SECTIONS.map((item) => {
                const isSelected = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition ${
                      isSelected
                        ? "bg-[#ffd426] font-semibold text-slate-900 shadow-2xs"
                        : "font-medium text-slate-700 hover:bg-slate-100/80"
                    }`}
                  >
                    <SidebarSectionIcon type={item.icon} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
 
          {/* Wavy Blue Divider */}
          <div className="my-4 px-2" aria-hidden="true">
            <WavyDivider />
          </div>
 
          {/* Actions Group */}
          <div className="px-1.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-600 uppercase">
              <span>⚡</span>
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
 
      {/* Main Content Area */}
      <main className="max-w-[1440px] flex-1 px-6 pb-16 lg:px-9">
        {/* Sticky Top Breadcrumb + Solicitation Title Header */}
        <div
          id="solicitation-overview"
          className="sticky top-0 z-20 -mx-6 mb-5 border-b border-slate-100/80 bg-white/95 px-6 pt-4 pb-3.5 backdrop-blur-xs lg:-mx-9 lg:px-9"
        >
          <div className="mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goToSolicitationsList}
                className="cursor-pointer text-slate-500 hover:text-blue-700 hover:underline"
              >
                Solicitations
              </button>
              <span className="text-slate-400">›</span>
              <span className="font-semibold text-slate-900">
                Solicitation Details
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
                  Solicitation # {normalized.solicitationNumber}
                </h1>
 
                <span className="rounded-full border border-[#e0e7ff] bg-[#eef2ff] px-3.5 py-1 text-xs font-medium text-[#4f46e5]">
                  Solicitation Type: {normalized.solicitationType}
                </span>
 
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      normalized.isActiveStatus
                        ? "bg-emerald-500"
                        : "bg-[#2563eb]"
                    }`}
                  />
                  {normalized.statusLabel}
                </span>
              </div>
 
              {normalized.summarySubtitle && (
                <p className="mt-1.5 max-w-5xl text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                  {normalized.description}
                </p>
              )}
            </header>
          )}
        </div>
 
        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-2xs">
            Loading solicitation details...
          </div>
        )}
 
        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        )}
 
        {!loading && !error && normalized && (
          <>
            {/* Posted Date & Response Due Date Row */}
            <section className="mb-8 grid grid-cols-1 gap-6 pb-2 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#2563eb] uppercase">
                  <ClockSmallIcon />
                  <span>Posted Date</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800">
                  {formatDateTime(normalized.postedDate)}
                </div>
              </div>
 
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#2563eb] uppercase">
                  <CalendarSmallIcon />
                  <span>Response Due Date</span>
                </div>
                <div className="text-[13px] font-medium text-slate-800">
                  {formatDateTime(normalized.responseDueDate)}
                </div>
              </div>
            </section>
 
            {/* Agency Information */}
            <section id="agency-information" className="mb-8 scroll-mt-36">
              <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                Agency Information
              </h2>
              <div className="grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Agency Name
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <InfoCircleIcon />
                    <span>{normalized.office}</span>
                  </div>
                </div>
 
                <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Top Level Agency
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <InfoCircleIcon />
                    <span>{normalized.topOfficeName}</span>
                  </div>
                </div>
 
                <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Office
                  </div>
                  <div className="text-xs text-slate-600">
                    {normalized.office}
                  </div>
                </div>
              </div>
            </section>
 
            {/* Classifications */}
            <section id="classifications" className="mb-8 scroll-mt-36">
              <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                Classifications
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="min-h-[112px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    NAICS
                  </div>
                  <div className="text-xs leading-relaxed text-slate-600">
                    {normalized.naics}
                  </div>
                </div>
 
                <div className="min-h-[112px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    PSC
                  </div>
                  <div className="text-xs leading-relaxed text-slate-600">
                    {normalized.psc}
                  </div>
                </div>
 
                <div className="min-h-[112px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Set-Aside
                  </div>
                  <div className="text-xs leading-relaxed text-slate-600">
                    {normalized.setAside}
                  </div>
                </div>
 
                <div className="min-h-[112px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Place of Performance
                  </div>
                  <div className="text-xs leading-relaxed text-slate-600">
                    {normalized.placeOfPerformance}
                  </div>
                </div>
              </div>
            </section>
 
            {/* Description */}
            <section id="description" className="mb-8 scroll-mt-36">
              <h2 className="mb-2.5 text-lg font-bold text-[#111827]">
                Description
              </h2>
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-[13px]">
                {normalized.description}
              </p>
            </section>
 
            {/* Contact Information */}
            <section id="contact-information" className="mb-8 scroll-mt-36">
              <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                Contact Information
              </h2>
              <div className="grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
                <div className="min-h-[120px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Primary Point of Contact
                  </div>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div>{normalized.contactHeaderLine}</div>
                    <div>
                      <span className="font-semibold text-slate-700">
                        Email:
                      </span>{" "}
                      {normalized.contactEmail !== "--" ? (
                        <a
                          href={`mailto:${normalized.contactEmail}`}
                          className="text-blue-700 underline hover:text-blue-900"
                        >
                          {normalized.contactEmail}
                        </a>
                      ) : (
                        "--"
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">
                        Phone:
                      </span>{" "}
                      {normalized.contactPhone}
                    </div>
                  </div>
                </div>
 
                <div className="min-h-[120px] rounded-2xl border border-slate-200/90 bg-white px-6 py-5 shadow-[0_3px_10px_rgba(15,23,42,0.06)]">
                  <div className="mb-2 text-sm font-semibold text-slate-800">
                    Contracting Office Address
                  </div>
                  <div className="text-xs leading-relaxed text-slate-600">
                    {normalized.placeOfPerformance}
                  </div>
                </div>
              </div>
            </section>
 
            {/* Links & Attachments */}
            <section id="links-attachments" className="mb-8 scroll-mt-36">
              <h2 className="mb-3 text-lg font-bold text-[#111827]">
                Links &amp; Attachments
              </h2>
 
              <h3 className="mb-2 text-sm font-semibold text-slate-800">
                Links
              </h3>
              <div className="mb-5 max-w-3xl overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#dce8fc] text-slate-900">
                      <th className="w-1/2 px-3.5 py-2 font-semibold">Link</th>
                      <th className="w-1/2 px-3.5 py-2 font-semibold">
                        Updated Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                    {normalized.links.length > 0 ? (
                      normalized.links.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="px-3.5 py-2">
                            <a
                              href={item.url}
                              onClick={(e) => e.preventDefault()}
                              className="text-slate-800 underline decoration-slate-500 underline-offset-2 hover:text-blue-700"
                            >
                              {item.label}
                            </a>
                          </td>
                          <td className="px-3.5 py-2">
                            {formatDateTime(item.updatedDate)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan={2}
                          className="px-3.5 py-3 text-slate-500"
                        >
                          No links available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
 
              <h3 className="mb-2 text-sm font-semibold text-slate-800">
                Attachments
              </h3>
              {normalized.attachments.length > 0 ? (
                <div className="max-w-3xl overflow-x-auto rounded-md border border-slate-200">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#dce8fc] text-slate-900">
                        <th className="w-1/2 px-3.5 py-2 font-semibold">
                          File Name
                        </th>
                        <th className="w-1/2 px-3.5 py-2 font-semibold">
                          Updated Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                      {normalized.attachments.map((att) => (
                        <tr key={att.id} className="hover:bg-slate-50/80">
                          <td className="px-3.5 py-2">
                            <a
                              href={att.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 underline hover:text-blue-900"
                            >
                              {att.name}
                            </a>
                          </td>
                          <td className="px-3.5 py-2">
                            {formatDateTime(att.updatedDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200/90 bg-white px-6 py-4 text-xs text-slate-600 shadow-2xs">
                  No attachments have been added to this opportunity.
                </div>
              )}
            </section>
 
            {/* History Timeline */}
            <section id="history" className="scroll-mt-36">
              <h2 className="mb-3.5 text-lg font-bold text-[#111827]">
                History
              </h2>
              {normalized.history.length > 0 ? (
                <ul className="relative pl-1">
                  {normalized.history.map((entry, idx) => {
                    const isLast = idx === normalized.history.length - 1;
                    return (
                      <li
                        key={entry.id}
                        className="relative flex items-start gap-3 pb-5 last:pb-0"
                      >
                        {/* Vertical Connector Line */}
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="absolute top-3 left-[4.5px] h-full w-[1.5px] bg-blue-200"
                          />
                        )}
 
                        {/* Blue Timeline Dot */}
                        <span className="relative z-10 mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#2563eb]" />
 
                        <div className="text-xs">
                          <div className="font-medium text-slate-800">
                            {formatHistoryDateTime(entry.timestamp)}
                          </div>
                          {entry.url ? (
                            <a
                              href={entry.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-block font-medium text-[#1d4ed8] underline hover:text-blue-900"
                            >
                              {entry.label}
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                navigate(
                                  `${location.pathname}${location.search}`
                                );
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="mt-0.5 inline-block cursor-pointer font-medium text-[#1d4ed8] underline hover:text-blue-900"
                            >
                              {entry.label}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="text-xs text-slate-500">
                  No history events recorded.
                </div>
              )}
            </section>
          </>
        )}
      </main>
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
 
function SidebarSectionIcon({ type }) {
  if (type === "agency") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 21h18M5 21V7l7-4 7 4v14M9 11h2m2 0h2M9 15h2m2 0h2"
        />
      </svg>
    );
  }
 
  if (type === "classifications") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7 7h.01M3 3h8l10 10-8 8L3 11V3Z"
        />
      </svg>
    );
  }
 
  if (type === "description") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm3 9h5m-5 4h5"
        />
      </svg>
    );
  }
 
  if (type === "contact") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path
          strokeLinecap="round"
          d="M6 16c.6-1.5 1.8-2 3-2s2.4.5 3 2m3-6h3m-3 4h3"
        />
      </svg>
    );
  }
 
  if (type === "attachments") {
    return (
      <svg
        className="h-4 w-4 shrink-0 text-slate-700"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m21.44 11.05-8.49 8.49a5.5 5.5 0 0 1-7.78-7.78l8.49-8.49a3.5 3.5 0 0 1 4.95 4.95l-8.49 8.49a1.5 1.5 0 0 1-2.12-2.12l7.78-7.78"
        />
      </svg>
    );
  }
 
  return (
    <svg
      className="h-4 w-4 shrink-0 text-slate-700"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </svg>
  );
}
 
function ClockSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </svg>
  );
}
 
function CalendarSmallIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 text-[#2563eb]"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path strokeLinecap="round" d="M8 2v4m8-4v4M3 10h18" />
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
 
