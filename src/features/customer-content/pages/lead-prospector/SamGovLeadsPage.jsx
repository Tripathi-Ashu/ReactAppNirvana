import LeadDiscoveryPage from "../../components/lead-prospector/LeadDiscoveryPage";

import {
  getSamGovLeads,
} from "../../api/leadProspectorApi";

import {
  categoryPageFilterCategories,
} from "../../utils/advancedLeadFilter";

export default function SamGovLeadsPage() {
  return (
    <LeadDiscoveryPage
      title="SAM.gov Leads"
      breadcrumbLabel="SAM.gov Leads"
      fetchFunction={getSamGovLeads}
      defaultCategory="agency"
      categories={categoryPageFilterCategories}
      searchPlaceholder="Search by Agency, Set-Aside, PSC, ..."
      valuePlaceholder="Start typing or select"
    />
  );
}