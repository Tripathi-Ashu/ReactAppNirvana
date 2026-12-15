import { getStoredAccessToken } from "../../../auth/oidcConfig";

// In dev, use Vite's same-origin proxy to avoid browser CORS preflights.
const API_BASE_URL = (import.meta.env.DEV ? "" : import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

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
  const token = getStoredAccessToken();

  try {
    const res = await fetch(`${API_BASE_URL}/api/customer-content/overview`, {
      method: "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.tools)) return data.tools;
    }
  } catch {
    // Endpoint 404 ya unavailable hone par default tools array return karein
  }

  return DEFAULT_OVERVIEW_TOOLS;
}
