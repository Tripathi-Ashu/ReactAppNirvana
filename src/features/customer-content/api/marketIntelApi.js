import { gatewayFetch } from "../../../shared/api/gatewayClient";

export function unwrapMarketIntelRecord(payload, id) {
  let value = payload;
  const recordKeys = ["awardId", "solicitationNumber", "contractKey", "vehicleKey", "id"];
  const envelopeKeys = [
    "award", "solicitation", "vehicle", "data", "result", "record", "item",
    "content", "items", "records",
  ];

  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(value)) {
      value = value.find((item) =>
        recordKeys.some((key) => String(item?.[key] ?? "") === String(id))
      ) ?? (value.length === 1 ? value[0] : null);
      continue;
    }

    if (!value || typeof value !== "object") return {};
    const nestedKey = envelopeKeys.find((key) => value[key] != null);
    if (!nestedKey) return value;
    value = value[nestedKey];
  }

  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

async function fetchMarketIntelDetail(endpoint, id, signal) {
  if (!id) throw new Error("A record ID is required");

  const response = await gatewayFetch(`${endpoint}/${encodeURIComponent(id)}`, {
    method: "GET",
    signal,
  });
  return response.json();
}

export function fetchAwardDetail(awardId, signal) {
  return fetchMarketIntelDetail("/api/spend-insights/awards", awardId, signal);
}

export function fetchSolicitationDetail(solicitationNumber, signal) {
  return fetchMarketIntelDetail("/api/spend-insights/solicitations", solicitationNumber, signal);
}

export function fetchVehicleDetail(contractKey, signal) {
  return fetchMarketIntelDetail("/api/spend-insights/vehicles", contractKey, signal);
}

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

  try {
    const response = await gatewayFetch(`${endpoint}?${params.toString()}`, { method: "GET" });
    return await response.json();
  } catch (err) {
    // Same behaviour as before: a rejected session sends the user back to login
    if (err.status === 401) {
      window.sessionStorage.clear();
      window.location.href = "/";
      throw new Error("Session expired. Redirecting to login...", { cause: err });
    }
    throw new Error(`API Error (${err.status ?? "network"}): Failed to load records`, { cause: err });
  }
}
