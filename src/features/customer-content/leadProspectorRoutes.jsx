import LeadWorkspacePage from "./pages/lead-prospector/LeadWorkspacePage";
import FindAndNurturePage from "./pages/lead-prospector/FindAndNurturePage";
import ProcurementNoticesPage from "./pages/lead-prospector/ProcurementNoticesPage";
import SamGovLeadsPage from "./pages/lead-prospector/SamGovLeadsPage";
import ReCompetesPage from "./pages/lead-prospector/ReCompetesPage";

const leadProspectorRoutes = [
  { path: "lead-workspace", element: <LeadWorkspacePage /> },
  { path: "find-and-nurture", element: <FindAndNurturePage /> },
  { path: "procurement-notices", element: <ProcurementNoticesPage /> },
  { path: "sam.gov-leads", element: <SamGovLeadsPage /> },
  { path: "recompetes", element: <ReCompetesPage /> },
];

export default leadProspectorRoutes;
