import CustomerContent from "./pages/CustomerContent";
import MarketIntelDataPage from "./pages/MarketIntelDataPage";
import AwardDetailPage from "./pages/AwardDetailPage";
import SolicitationDetailPage from "./pages/SolicitationDetailPage";
import VehicleDetailPage from "./pages/VehicleDetailPage";
 
const customerContentRoutes = [
  { path: "customer-content", element: <CustomerContent /> },
  { path: "data/:type", element: <MarketIntelDataPage /> },
  { path: "data/awards/:awardId", element: <AwardDetailPage /> },
  {
    path: "data/solicitations/:solicitationNumber",
    element: <SolicitationDetailPage />,
  },
  { path: "data/vehicles/:contractKey", element: <VehicleDetailPage /> },
];
 
export default customerContentRoutes;
 