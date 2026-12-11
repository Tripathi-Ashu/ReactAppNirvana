import CustomerContent from "./pages/CustomerContent";
import MarketIntelDataPage from "./pages/MarketIntelDataPage";

const customerContentRoutes = [
  { path: "customer-content", element: <CustomerContent /> },
  { path: "data/:type", element: <MarketIntelDataPage /> },
];

export default customerContentRoutes;