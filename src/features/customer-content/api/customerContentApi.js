import { gatewayFetch } from "../../../shared/api/gatewayClient";

const DEFAULT_OVERVIEW_TOOLS = [
  {
    id: "market-intel",
    title: "Market Intel",
    description:
      "Analyze federal contract awards, solicitations, vehicles, vendors, and agency spending insights.",
  },
  {
    id: "lead-prospector",
    title: "Lead Prospector",
    description:
      "Identify key decision-makers, contracting officers, and business development leads.",
  },
];

export async function getCustomerContentOverview() {
  try {
    // gatewayFetch adds the Spring Boot auth_token and the gateway base URL
    const res = await gatewayFetch("/api/customer-content/overview", { method: "GET" });
    const data = await res.json();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.tools)) return data.tools;
  } catch {
    // Endpoint 404 ya unavailable hone par default tools array return karein
  }

  return DEFAULT_OVERVIEW_TOOLS;
}
