import { useEffect, useRef, useState } from "react";
import { getCustomerContentOverview } from "../api/customerContentApi";
import { customerClients } from "../mocks/customerContent";
import LeadProspectorCard from "../components/LeadProspectorCard";
import MarketIntelCard from "../components/MarketIntelCard";
 
export default function CustomerContent() {
  const [tools, setTools] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [hoveredClientId, setHoveredClientId] = useState(null);
  const dropdownRef = useRef(null);
 
  useEffect(() => {
    let active = true;
    getCustomerContentOverview().then((items) => {
      if (!active) return;
      const list = Array.isArray(items)
        ? items
        : Array.isArray(items?.tools)
          ? items.tools
          : [];
      setTools(list);
    });
    return () => { active = false; };
  }, []);
 
  useEffect(() => {
    if (!isOpen) return undefined;
    function handlePointerDown(event) {
      if (!dropdownRef.current?.contains(event.target)) setIsOpen(false);
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);
 
  const filteredClients = customerClients.filter((client) =>
    client.name.toLowerCase().includes(search.trim().toLowerCase()));
 
  function chooseClient(client) {
    setSelectedClient(client);
    setSearch("");
    setHoveredClientId(null);
    setIsOpen(false);
  }
 
  function clearClient() {
    setSelectedClient(null);
    setSearch("");
    setHoveredClientId(null);
    setIsOpen(false);
  }
 
  const safeTools = Array.isArray(tools) ? tools : [];
 
  return (
    <section className="min-h-[calc(100vh-160px)] bg-white">
      <div className="px-6 pb-9 pt-4 sm:pr-8 sm:pl-8 sm:pt-6">
        <h1 className="mb-0 text-[30px] font-bold leading-[40px] tracking-normal text-[#111827]">
          Customer Content
        </h1>
        <div className="mt-5 mb-0 grid h-full items-center gap-5 rounded-[12px] border border-[#DEE2E6] bg-white px-6 py-4 shadow-none sm:grid-cols-[1.45fr_1fr]">
          <p className="mb-[10px] w-fit max-w-full text-[20px] font-semibold leading-7 text-[#374151]">
            Choose the client you want to work with
          </p>
          <div className="relative" ref={dropdownRef}>
            <button
              id="client-select"
              type="button"
              aria-label={selectedClient?.name ?? "Select client"}
              aria-haspopup="listbox"
              aria-expanded={isOpen}
              onClick={() => setIsOpen((open) => !open)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white py-[11px] pl-[14px] pr-[30px] text-left text-base leading-5 text-slate-900 shadow-sm outline-none transition hover:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className={selectedClient ? "truncate" : "text-slate-700"}>
                {selectedClient?.name ?? "Select client"}
              </span>
              <span className="ml-3 shrink-0 text-slate-400"><ChevronIcon open={isOpen} /></span>
            </button>
            {selectedClient && (
              <button
                type="button"
                aria-label="Clear selected client"
                onClick={clearClient}
                className="absolute right-[67px] top-1/2 -translate-y-1/2 px-2 text-sm font-semibold text-blue-600 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                ×
              </button>
            )}
            {isOpen && (
              <div className="absolute right-0 z-20 mt-1 w-full rounded-b-xl border border-slate-200 bg-white p-2 shadow-lg sm:min-w-[340px]">
                <input
                  autoFocus
                  type="search"
                  aria-label="Search clients"
                  placeholder="Search clients"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-[14px] py-[11px] text-base leading-5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <ul role="listbox" aria-label="Clients" className="max-h-64 overflow-y-auto p-[10px]">
                  {filteredClients.map((client) => (
                    <li key={client.id} role="option" aria-selected={selectedClient?.id === client.id} className="mb-[5px]">
                      <ClientOption
                        client={client}
                        selected={selectedClient?.id === client.id}
                        selectedClientId={selectedClient?.id}
                        hoveredClientId={hoveredClientId}
                        onChoose={chooseClient}
                        onClear={clearClient}
                        onHover={setHoveredClientId}
                      />
                    </li>
                  ))}
                  {filteredClients.length === 0 && (
                    <li className="px-4 py-3 text-sm text-slate-500">No clients found.</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
 
      {selectedClient && (
        <div className="bg-[#fafafa] px-[9px] py-8 sm:px-[9px] sm:py-8">
          <div className="w-full">
            <h2 className="mb-[18px] text-lg font-semibold text-slate-700 sm:text-xl">
              {selectedClient.name}
            </h2>
            <div className="grid gap-9 lg:grid-cols-2">
              {safeTools.map((tool) => tool.id === "market-intel"
                ? <MarketIntelCard key={tool.id} description={tool.description} selectedClient={selectedClient} />
                : <LeadProspectorCard key={tool.id} description={tool.description} selectedClient={selectedClient} />)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
 
function ClientOption({ client, selected, selectedClientId, hoveredClientId, onChoose, onClear, onHover }) {
  const isHovered = hoveredClientId === client.id;
  const icon = selected
    ? hoveredClientId && hoveredClientId !== selectedClientId ? "check" : "remove"
    : isHovered ? "add" : null;
 
  return (
    <button
      type="button"
      onClick={() => selected ? onClear() : onChoose(client)}
      onMouseEnter={() => onHover(client.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(client.id)}
      onBlur={() => onHover(null)}
      className={`relative flex w-full items-center rounded-lg py-2 pl-[15px] pr-2 text-left text-base font-semibold leading-6 transition hover:bg-[#F0F7FF] focus-visible:bg-[#F0F7FF] focus-visible:outline-none ${
        selected ? "bg-[#F0F7FF] text-[#111827]" : "text-[#4B5563]"
      }`}
    >
      {client.name}
      <span className="absolute right-2 top-1/2 grid h-[22px] w-[22px] -translate-y-1/2 place-items-center" aria-hidden="true">
        <ClientOptionIcon kind={icon} />
      </span>
    </button>
  );
}
 
function ClientOptionIcon({ kind }) {
  if (!kind) return null;
 
  if (kind === "remove") {
    return (
      <svg className="h-[22px] w-[22px]" viewBox="0 0 22 22" fill="none">
        <path d="m7 7 8 8m0-8-8 8" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
 
  if (kind === "check") {
    return (
      <svg className="h-[22px] w-[22px]" viewBox="0 0 22 22" fill="none">
        <path d="m4 11.5 4.5 4.5L18 6.5" stroke="#22C55E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
 
  return (
    <svg className="h-[22px] w-[22px]" viewBox="0 0 22 22" fill="none">
      <path d="M11 5v12M5 11h12" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
 
function ChevronIcon({ open }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`}
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="m4.5 7.5 5.5 5 5.5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
 