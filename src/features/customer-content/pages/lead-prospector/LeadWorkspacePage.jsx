import { Link, useSearchParams } from "react-router";
import {
  getLeadWorkspace,
  updateLeadStatus,
  removeLeadFromWorkspace,
} from "../../api/leadProspectorApi";
import useLeads from "../../hooks/useLeads";
import LeadList from "../../components/lead-prospector/LeadList";
import { getWorkspaceGroups } from "../../utils/leadWorkspaceGroups";
import LeadPageHeader from "../../components/lead-prospector/LeadPageHeader";
import { customerClients } from "../../mocks/customerContent";
import { useState, useMemo } from "react";
import EditLeadModal from "../../components/lead-prospector/EditLeadModal";
import LeadFilters from "../../components/lead-prospector/LeadFilters";

import {
  initialLeadFilters,
  getLeadFilterOptions,
  filterLeads,
} from "../../utils/leadProspectorFilter";
export default function LeadWorkspacePage() {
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

const findNewLeadsUrl = `/find-and-nurture${
  searchParams.toString()
    ? `?${searchParams.toString()}`
    : ""
}`;

  const {
  leads,
  loading,
  error,
  setLeads,
  setTotalElements,
} = useLeads(getLeadWorkspace, accountCode);
const [editingLead, setEditingLead] = useState(null);
const [filters, setFilters] = useState({
  ...initialLeadFilters,
});

const filterOptions = useMemo(
  () => getLeadFilterOptions(leads || []),
  [leads]
);

const filteredLeads = useMemo(
  () => filterLeads(leads || [], filters),
  [leads, filters]
);
const workspaceGroups = useMemo(
  () => getWorkspaceGroups(leads),
  [leads]
);
  if (!accountCode) {
    return (
      <div className="p-6 text-center text-slate-600">
        Select a client from{" "}
        <Link
          to="/customer-content"
          className="font-semibold text-blue-600 underline"
        >
          Customer Content
        </Link>{" "}
        before opening Lead Workspace.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-slate-500">
        Loading leads...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-red-600">
        {error}
      </div>
    );
  }
  function handleEditLead(lead) {
  setEditingLead(lead);
}
function handleBookmarkLead(lead) {
  console.log("Bookmark lead:", lead);
}

function handleAgencyInfo(lead) {
  console.log("Agency information:", lead);
}
async function handleSaveLead(leadId, status) {
  const updatedLead = await updateLeadStatus(
    accountCode,
    leadId,
    status
  );

  setLeads((previousLeads) =>
    previousLeads.map((lead) =>
      lead.id === updatedLead.id
        ? updatedLead
        : lead
    )
  );
}

async function handleRemoveLead(leadId) {
  await removeLeadFromWorkspace(
    accountCode,
    leadId
  );

  setLeads((previousLeads) =>
    previousLeads.filter(
      (lead) => String(lead.id) !== String(leadId)
    )
  );

  setTotalElements((previous) =>
    Math.max(0, previous - 1)
  );
}
  return (
    <section className="min-h-[calc(100vh-160px)] bg-white">

      {/* Temporary page heading */}
      <LeadPageHeader
  title="Lead Workspace"
  description="Manage and organize potential leads."
  customerName={customerName}
  actionLabel="Find New Leads"
  actionTo={findNewLeadsUrl}
/>
<LeadFilters
  filters={filters}
  options={filterOptions}
  onChange={setFilters}
/>
      {/* Workspace columns */}
  {/* Workspace status groups */}
<div className="@container bg-[#F8F8F8] px-4 py-6 sm:px-8">

  <div className="grid grid-cols-1 items-start gap-6 @min-[768px]:grid-cols-2 @min-[1300px]:grid-cols-4">

    {workspaceGroups.map((group) => {
      const groupLeads = filteredLeads.filter(
        (lead) =>
          (lead.status || "unknown") === group.key
      );

      return (
        <section
          key={group.key}
          className="min-w-0 self-start rounded-[24px] border border-[#E5E7EB] bg-[#EDEEF0]"
        >
          {/* Group header */}
          <div
            className={`flex items-center justify-between gap-3 rounded-t-[23px] px-6 py-5 ${group.headerClass}`}
          >
            <h2 className="text-xl font-bold text-[#292F33]">
              {group.label}
            </h2>

            <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-white px-2 text-base font-semibold text-[#292F33]">
              {groupLeads.length}
            </span>
          </div>

          {/* Group cards */}
          <div className="p-3 sm:p-4">
            <LeadList
              leads={groupLeads}
              maxColumns={1}
              emptyMessage="No leads available."
              onEdit={handleEditLead}
              onBookmark={handleBookmarkLead}
              onAgencyInfo={handleAgencyInfo}
             
            />
          </div>
        </section>
      );
    })}

  </div>
</div>
{editingLead && (
  <EditLeadModal
    key={`${accountCode}-${editingLead.id}`}
    lead={editingLead}
    groups={workspaceGroups}
    onClose={() => setEditingLead(null)}
    onSave={handleSaveLead}
    onRemove={handleRemoveLead}
  />
)}
    </section>
  );
}