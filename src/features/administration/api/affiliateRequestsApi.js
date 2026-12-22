import { liferayFetch } from "../../../auth/liferayAuth";
import { liferayObjectUrl } from "../../../shared/api/liferayApi";

const API_URL = liferayObjectUrl("affiliaterequests");

function toDisplayValue(value, fallback = "") {
  if (value == null || value === "") return fallback;
  if (typeof value === "string" || typeof value === "number") return String(value);

  if (Array.isArray(value)) {
    return value.map((item) => toDisplayValue(item)).filter(Boolean).join(", ");
  }

  if (typeof value === "object") {
    return toDisplayValue(
      value.name ?? value.label ?? value.key ?? value.value,
      fallback
    );
  }

  return fallback;
}

function toDisplayDate(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function toAffiliateRequest(item) {
  return {
    ...item,
    id: item.id ?? item.externalReferenceCode,
    firstName: toDisplayValue(item.firstName ?? item.givenName),
    lastName: toDisplayValue(item.lastName ?? item.familyName),
    email: toDisplayValue(item.emailAddress ?? item.email),
    company: toDisplayValue(item.companyName ?? item.company),
    status: toDisplayValue(item.applicationStatus ?? item.status, "Pending"),
    createDate: toDisplayDate(item.dateCreated ?? item.createDate),
  };
}

export async function getAffiliateRequests({ signal } = {}) {
  const response = await liferayFetch(`${API_URL}?page=1&pageSize=200`, {
    method: "GET",
    signal,
  });

  const items = Array.isArray(response)
    ? response
    : response?.items ?? response?.data ?? [];

  if (!Array.isArray(items)) {
    throw new Error("Liferay returned an unexpected Affiliate Requests response.");
  }

  return items.map(toAffiliateRequest);
}

export async function createAffiliateRequest(values) {
  const payload = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    emailAddress: values.emailAddress.trim(),
    companyName: values.companyName.trim(),
    applicationStatus: values.applicationStatus,
  };

  return liferayFetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getAffiliateRequestSaveError(error) {
  if (error?.status === 403) {
    return "Liferay rejected this create request (403). Grant the Liferay OAuth2 app Write access to the Affiliate Requests object and grant the signed-in user's role the Add Object Entry permission, then sign in again.";
  }

  let detail = error?.body ?? "";
  try {
    const body = JSON.parse(detail);
    detail = body.detail ?? body.message ?? body.title ?? detail;
  } catch {
    // Keep plain-text Liferay error responses readable.
  }

  return detail || error?.message || "Could not save the Affiliate Request to Liferay.";
}
