import { liferayFetch } from "../../../auth/liferayAuth";
import { liferayObjectUrl } from "../../../shared/api/liferayApi";

const requestCollections = {
  collaboration: "collaborationrequests",
  contact: "contactrequests",
  demo: "demorequests",
  "user-feedback": "userfeedbackrequests",
};

export function getAdministrationRequestLoadError(type, error) {
  const collection = requestCollections[type];
  const endpoint = collection ? liferayObjectUrl(collection) : "Liferay Objects";

  if (error?.status === 403) {
    return `Liferay denied access to ${type} requests (403). Grant the OAuth2 app Read access to this object and the signed-in user's role View permission, then sign in again.`;
  }

  if (error?.status === 404) {
    return `Liferay could not find ${endpoint} (404). Check that this Object is published and that its REST API context path matches the configured collection.`;
  }

  let detail = error?.body ?? "";
  try {
    const body = JSON.parse(detail);
    detail = body.detail ?? body.message ?? body.title ?? detail;
  } catch {
    // Keep plain-text Liferay error responses readable.
  }

  return detail || error?.message || `Could not load ${type} requests from Liferay.`;
}

function displayValue(value, fallback = "") {
  if (value == null || value === "") return fallback;
  if (typeof value === "string" || typeof value === "number") return String(value);

  if (Array.isArray(value)) {
    return value.map((item) => displayValue(item)).filter(Boolean).join(", ");
  }

  if (typeof value === "object") {
    return displayValue(
      value.name ?? value.label ?? value.key ?? value.value ?? value.date,
      fallback
    );
  }

  return fallback;
}

function plainText(value) {
  if (!value) return "";
  const document = new DOMParser().parseFromString(String(value), "text/html");
  return (document.body.textContent || "").replace(/\s+/g, " ").trim();
}

function formatDate(value) {
  const text = displayValue(value);
  if (!text) return "";

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function mapRequest(item) {
  return {
    ...item,
    id: item.id ?? item.externalReferenceCode,
    firstName: displayValue(item.firstName ?? item.givenName),
    lastName: displayValue(item.lastName ?? item.familyName),
    email: displayValue(item.emailAddress ?? item.email),
    company: displayValue(item.companyName ?? item.company),
    phone: displayValue(item.phoneNumber ?? item.phone),
    message: plainText(displayValue(item.message ?? item.feedbackMessage)),
    status: displayValue(item.applicationStatus ?? item.status, "Pending"),
    demoDate: formatDate(
      item.demoDate ?? item.requestedDemoDate ?? item.dateOfDemo
    ),
    createDate: formatDate(item.dateCreated ?? item.createDate),
    siteId: displayValue(item.siteId),
    instanceId: displayValue(item.instanceId),
  };
}

export async function getAdministrationRequestsFromLiferay(type, { signal } = {}) {
  const collection = requestCollections[type];
  if (!collection) throw new Error(`Unknown Administration request type: ${type}`);

  const response = await liferayFetch(
    `${liferayObjectUrl(collection)}?page=1&pageSize=200`,
    { method: "GET", signal }
  );

  const items = Array.isArray(response)
    ? response
    : response?.items ?? response?.data ?? [];

  if (!Array.isArray(items)) {
    throw new Error(`Liferay returned an unexpected ${type} requests response.`);
  }

  return items.map(mapRequest);
}
