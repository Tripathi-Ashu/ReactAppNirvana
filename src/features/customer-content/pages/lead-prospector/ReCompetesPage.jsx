import LeadDiscoveryPage from "../../components/lead-prospector/LeadDiscoveryPage";

import {
  getRecompetes,
} from "../../api/leadProspectorApi";

import {
  categoryPageFilterCategories,
} from "../../utils/advancedLeadFilter";

export default function ReCompetesPage() {
  return (
    <LeadDiscoveryPage
      title="Re-Competes"
      breadcrumbLabel="Re-Competes"
      fetchFunction={getRecompetes}
      defaultCategory="agency"
      categories={categoryPageFilterCategories}
      searchPlaceholder="Search by Agency, Set-Aside, PSC, ..."
      valuePlaceholder="Start typing or select"
    />
  );
}