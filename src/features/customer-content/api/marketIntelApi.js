import { gatewayFetch } from "../../../shared/api/gatewayClient";

const RECORD_KEYS = [
  "awardId",
  "solicitationNumber",
  "contractNumber",
  "contractKey",
  "vehicleKey",
  "id",
];

const ENVELOPE_KEYS = [
  "data",
  "result",
  "record",
  "item",
  "content",
  "items",
  "records",
  "award",
  "solicitation",
  "vehicle",
];

const hasRecordKey = (obj) => RECORD_KEYS.some((key) => obj?.[key] != null);

export function unwrapMarketIntelRecord(payload, id) {
  let value = payload;
  const target = String(id ?? "").trim();

  for (let depth = 0; depth < 5; depth += 1) {
    if (Array.isArray(value)) {
      value =
        value.find((item) =>
          RECORD_KEYS.some((key) => String(item?.[key] ?? "") === target)
        ) ?? (value.length === 1 ? value[0] : null);
      continue;
    }

    if (!value || typeof value !== "object") return {};

    // Already the record itself, so don't unwrap nested objects like `vehicle`.
    if (hasRecordKey(value)) return value;

    const nestedKey = ENVELOPE_KEYS.find(
      (key) => value[key] != null && typeof value[key] === "object"
    );
    if (!nestedKey) return value;
    value = value[nestedKey];
  }

  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

async function toApiError(err, fallbackMessage) {
  const status = err?.status;
  let message = err?.message || fallbackMessage;

  // Surface the backend message if the gateway attached the response/body.
  try {
    const body = err?.body ?? (await err?.response?.clone?.().json?.());
    message = body?.message || body?.error || message;
  } catch {
    // ignore non-JSON error body
  }

  const apiError = new Error(`API Error (${status ?? "network"}): ${message}`, {
    cause: err,
  });
  apiError.status = status;
  return apiError;
}

async function fetchMarketIntelDetail(endpoint, id, signal, { query = "", label = "record" } = {}) {
  const cleanId = String(id ?? "").trim();
  if (!cleanId) throw new Error(`${label} ID is required`);

  try {
    const response = await gatewayFetch(
      `${endpoint}/${encodeURIComponent(cleanId)}${query}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        signal,
      }
    );
    const json = await response.json();
    return unwrapMarketIntelRecord(json, cleanId);
  } catch (err) {
    if (err?.name === "AbortError") throw err; // let callers handle cancellation
    throw await toApiError(err, `Failed to load ${label.toLowerCase()} details`);
  }
}

export function fetchAwardDetail(awardId, signal) {
  return fetchMarketIntelDetail("/api/spend-insights/awards", awardId, signal, {
    label: "Award",
  });
}

export function fetchSolicitationDetail(solicitationNumber, signal) {
  return fetchMarketIntelDetail(
    "/api/spend-insights/solicitations",
    solicitationNumber,
    signal,
    { label: "Solicitation" }
  );
}

export function fetchVehicleDetail(contractKey, signal) {
  return fetchMarketIntelDetail("/api/spend-insights/vehicles", contractKey, signal, {
    label: "Vehicle",
  });
}

export function fetchContractDetail(
  contractNumber,
  signal,
  accountExternalReferenceCode = ""
) {
  const params = new URLSearchParams();
  if (accountExternalReferenceCode) {
    params.set("accountExternalReferenceCode", accountExternalReferenceCode);
  }
  const queryString = params.toString();

  return fetchMarketIntelDetail("/api/spend-insights/contracts", contractNumber, signal, {
    query: queryString ? `?${queryString}` : "",
    label: "Contract",
  });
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
  signal,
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
    const response = await gatewayFetch(`${endpoint}?${params.toString()}`, {
      method: "GET",
      signal,
    });
    return await response.json();
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw await toApiError(err, "Failed to load records");
  }
}