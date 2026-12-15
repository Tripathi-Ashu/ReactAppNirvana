import { getStoredAccessToken } from "../../../auth/oidcConfig";

// In dev, use Vite's same-origin proxy to avoid browser CORS preflights.
const API_BASE_URL = (import.meta.env.DEV ? "" : import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export async function fetchMarketIntelRecords({
  endpoint,
  accountExternalReferenceCode,
  page = 0,
  size = 20,
  keyword = "",
  matchType = "contains",
  filters = [],
  sortBy = "",
  sortDir = "desc",
}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("size", String(size));

  if (accountExternalReferenceCode) {
    params.set("accountExternalReferenceCode", accountExternalReferenceCode);
  }

  if (keyword.trim()) {
    params.set("keyword", keyword.trim());
    params.set("matchType", matchType);
  }

  if (Array.isArray(filters)) {
    filters.forEach((f) => {
      if (Array.isArray(f.values) && f.values.length > 0) {
        params.set(f.fieldKey, f.values.join(","));
      }
      if (f.from?.trim()) params.set(`${f.fieldKey}From`, f.from.trim());
      if (f.to?.trim()) params.set(`${f.fieldKey}To`, f.to.trim());
    });
  }

  if (sortBy) {
    params.set("sortBy", sortBy);
    params.set("sortDir", sortDir);
  }

  const token = getStoredAccessToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}?${params.toString()}`, {
    method: "GET",
    headers,
  });

  if (response.status === 401) {
    window.localStorage.clear();
    window.location.href = "/";
    throw new Error("Session expired. Redirecting to login...");
  }

  if (!response.ok) {
    throw new Error(`API Error (${response.status}): Failed to load records`);
  }

  return response.json();
}
