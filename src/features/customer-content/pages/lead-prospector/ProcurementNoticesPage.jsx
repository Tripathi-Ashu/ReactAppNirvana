import LeadDiscoveryPage from "../../components/lead-prospector/LeadDiscoveryPage";

import {
  getProcurementNotices,
} from "../../api/leadProspectorApi";

import {
  categoryPageFilterCategories,
} from "../../utils/advancedLeadFilter";

export default function ProcurementNoticesPage() {
  return (
    <LeadDiscoveryPage
      title="Procurement Notices"
      breadcrumbLabel="Procurement Notices"
      fetchFunction={getProcurementNotices}
      defaultCategory="agency"
      categories={categoryPageFilterCategories}
      searchPlaceholder="Search by Agency, Set-Aside, PSC, ..."
      valuePlaceholder="Start typing or select"
    />
  );
}