// Calls Liferay Objects (/o/c/clients) directly with the PKCE Bearer token.

// liferayFetch() (src/auth/liferayAuth.js) adds the base URL + Authorization

// header and starts the Liferay login redirect when the token is missing.

import { liferayObjectUrl } from "../../../shared/api/liferayApi";

import { liferayFetch } from "../../../auth/liferayAuth";
 
function toRow(account) {

  const firstName = account.contactFirstName ?? account.pocFirstName ?? account.customerPocFirstName ?? "";

  const lastName = account.contactLastName ?? account.pocLastName ?? account.customerPocLastName ?? "";

  const customerPocName = [firstName, lastName]

    .map((name) => String(name).trim())

    .filter(Boolean)

    .join(" ");

  return {

    ...account,

    id: account.id ?? account.externalReferenceCode,

    accountType: normalizeAccountType(account.accountType ?? account.type),

    customerName: account.organizationName ?? account.customerName ?? account.name ?? "",

    accountExecutive: displayValue(account.accountExecutive),

    customerSuccess: displayValue(account.customerSuccess),

    customerPoc: customerPocName || account.customerPOC || account.customerPoc || "",

    uei: account.uEI ?? account.uei ?? "",

    cageCode: account.cAGECode ?? account.cageCode ?? "",

    primaryNaics: account.primaryNAICS ?? account.primaryNaics ?? "",

    active: account.active ?? String(account.clientStatus ?? "").toLowerCase() !== "inactive",

  };

}
function normalizeAccountType(value) {

  return String(value ?? "").trim().toUpperCase() === "B2B" ? "B2B" : "B2C";

}
 
function displayValue(value) {

  let text = Array.isArray(value) ? value.join(", ") : String(value ?? "");

  // Collapse wrappers accumulated by older status updates to one bracket pair.
  while (text.trim().startsWith("[[") && text.trim().endsWith("]]")) {
    text = text.trim().slice(1, -1);
  }

  return text;

}
 
// liferayFetch throws an Error with `.status` and `.body`; rebuild the same

// readable message the old fetch code produced.

function toErrorMessage(error) {

  if (error?.status === undefined) return error?.message ?? "Liferay client request failed";

  let detail = error.body ?? "";

  try {

    const body = JSON.parse(detail);

    detail = body.detail ?? body.message ?? body.title ?? detail;

    if (typeof detail !== "string") detail = JSON.stringify(detail);

  } catch {

    // Keep a plain-text error response readable as well.

  }

  return `Liferay client request failed (${error.status})${detail ? `: ${detail}` : ""}`;

}
 
async function requestClient(path = "", options = {}) {

  try {

    return await liferayFetch(liferayObjectUrl("clients", path), {

      ...options,

      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },

    });

  } catch (error) {

    throw new Error(toErrorMessage(error), { cause: error });

  }

}
 
function toFormValues(account) {

  const officeNumber = account.officeNumber ?? account.pocPhone ?? "";

  const parsedPhone = parseOfficeNumber(officeNumber);

  return {

    ...account,

    accountType: normalizeAccountType(account.accountType ?? account.type),

    uei: account.uEI ?? account.uei ?? "",

    cageCode: account.cAGECode ?? account.cageCode ?? "",

    primaryNaics: account.primaryNAICS ?? account.primaryNaics ?? "",

    pocFirstName: account.contactFirstName ?? account.pocFirstName ?? "",

    pocLastName: account.contactLastName ?? account.pocLastName ?? "",

    pocEmail: account.contactEmail ?? account.pocEmail ?? "",

    pocPhone: parsedPhone.number,

    businessOverview: account.companyDescription ?? account.businessOverview ?? "",

    address: account.addressLine1 ?? account.address ?? "",

    accountExecutive: toSelectionList(account.accountExecutive),

    customerSuccess: toSelectionList(account.customerSuccess),

    capabilities: toSelectionList(account.capabilities),

    phoneCountry: account.phoneCountry ?? parsedPhone.country,

    phonePrefix: account.phonePrefix ?? parsedPhone.prefix,

    phoneExtension: account.phoneExtension ?? parsedPhone.extension,

    industry: account.industry ?? "",

    pocDesignation: account.pocDesignation ?? "",

    legalName: account.legalName ?? account.organizationName ?? "",

    legalStructure: account.legalStructure ?? "",

    duns: account.duns ?? "",

    sic: account.sic ?? "",

    companyEmail: account.companyEmail ?? "",

    addressLine2: account.addressLine2 ?? "",

    city: account.city ?? "",

    state: account.state ?? "",

    zipCode: account.zipCode ?? "",

    country: account.country ?? "",

    companySize: account.companySize ?? "",

    revenue: account.revenue ?? "",

    yearEstablished: account.yearEstablished ?? "",

  };

}
 
function parseOfficeNumber(value) {

  const match = String(value).match(/^(\+\d+)\s*(.*?)(?:\s+ext\.?\s*(.*))?$/i);

  if (!match) return { number: value, country: "US", prefix: "+1", extension: "" };

  const [, prefix, number, extension = ""] = match;

  const countryByPrefix = { "+1": "US", "+44": "GB", "+91": "IN", "+61": "AU", "+64": "NZ", "+49": "DE", "+33": "FR", "+81": "JP", "+65": "SG", "+971": "AE", "+52": "MX" };

  return { number: number.trim(), country: countryByPrefix[prefix] ?? "US", prefix, extension: extension.trim() };

}
 
function toSelectionList(value) {

  if (Array.isArray(value)) return value;

  return typeof value === "string" && value ? value.split(",").map((item) => item.trim()).filter(Boolean) : [];

}
 
function toLiferayPayload(values) {

  const officeNumber = values.pocPhone

    ? [values.phonePrefix, values.pocPhone, values.phoneExtension && `ext ${values.phoneExtension}`].filter(Boolean).join(" ")

    : "";

  return {

    accountType: values.accountType,

    enterprise: values.enterprise,

    organizationName: values.organizationName,

    legalName: values.legalName,

    legalStructure: values.legalStructure,

    duns: values.duns,

    sic: values.sic,

    subDomain: values.subDomain,

    accountExecutive: values.accountExecutive,

    customerSuccess: values.customerSuccess,

    industry: values.industry,

    capabilities: values.capabilities,

    website: values.website,

    companyEmail: values.companyEmail,

    companySize: values.companySize,

    revenue: values.revenue,

    yearEstablished: values.yearEstablished,

    uEI: values.uei,

    cAGECode: values.cageCode,

    primaryNAICS: values.primaryNaics,

    contactFirstName: values.pocFirstName,

    contactLastName: values.pocLastName,

    contactEmail: values.pocEmail,

    contactDesignation: values.pocDesignation,

    officeNumber,

    companyDescription: values.businessOverview,

    addressLine1: values.address,

    addressLine2: values.addressLine2,

    city: values.city,

    state: values.state,

    zipCode: values.zipCode,

    country: values.country,

  };

}
 
export async function getAccounts({ type, page, pageSize }) {

  const fetchPage = (apiPage) => requestClient(`?page=${apiPage}&pageSize=200`);
 
  const firstPage = await fetchPage(1);

  const firstEntries = Array.isArray(firstPage) ? firstPage : firstPage.items ?? firstPage.data ?? [];

  // Liferay Headless Object responses expose the final page as `lastPage`.

  const lastPage = firstPage.lastPage ?? firstPage.pageCount ?? 1;

  const rest = await Promise.all(Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => fetchPage(i + 2)));

  const entries = firstEntries.concat(...rest.map((payload) =>

    Array.isArray(payload) ? payload : payload.items ?? payload.data ?? []));

  const list = entries.map(toRow).filter((account) => account.accountType === type);

  const start = (page - 1) * pageSize;

  return {

    items: list.slice(start, start + pageSize),

    total: list.length,

    page,

    pageSize,

  };

}
 
export async function getAccount(id) {

  const account = await requestClient(`/${encodeURIComponent(id)}`);

  return toFormValues(account);

}
 
export async function saveAccount(values) {

  const isEdit = Boolean(values.id);

  return requestClient(isEdit ? `/${encodeURIComponent(values.id)}` : "", {

    method: isEdit ? "PATCH" : "POST",

    body: JSON.stringify(toLiferayPayload(values)),

  });

}
 
export async function deleteAccount(id) {

  return requestClient(`/${encodeURIComponent(id)}`, { method: "DELETE" });

}
 
export async function toggleAccountStatus(id) {

  const account = await requestClient(`/${encodeURIComponent(id)}`);

  const currentStatus = String(account.clientStatus ?? "").trim().toLowerCase();

  const isActive = typeof account.active === "boolean" ? account.active : currentStatus !== "inactive";

  const nextStatus = isActive ? "Inactive" : "Active";

  return requestClient(`/${encodeURIComponent(id)}`, {

    method: "PATCH",

    // Only patch status so multi-select fields are not re-serialized on each toggle.
    body: JSON.stringify({ clientStatus: nextStatus }),

  });

}
