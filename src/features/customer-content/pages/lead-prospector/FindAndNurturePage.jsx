import LeadDiscoveryPage from "../../components/lead-prospector/LeadDiscoveryPage";

import {
  getFindAndNurtureLeads,
} from "../../api/leadProspectorApi";

export default function FindAndNurturePage() {
  return (
    <LeadDiscoveryPage
      title="Find and Nurture"
      breadcrumbLabel="Find & Nurture"
      fetchFunction={getFindAndNurtureLeads}
    />
  );
}