// List reads go through the Vite/Nginx same-origin proxy. Credentials stay on
// the proxy server and are never included in the browser bundle.

function toRow(account) {
  const firstName = account.contactFirstName ?? account.pocFirstName ?? account.customerPocFirstName ?? "";
  const lastName = account.contactLastName ?? account.pocLastName ?? account.customerPocLastName ?? "";
  return {
    ...account,
    id: account.id ?? account.externalReferenceCode,
    customerName: account.organizationName ?? account.customerName ?? account.name ?? "",
    accountExecutive: account.accountExecutive ?? "",
    customerSuccess: account.customerSuccess ?? "",
    customerPoc: account.customerPOC ?? account.customerPoc ?? [firstName, lastName].filter(Boolean).join(" "),
    uei: account.uEI ?? account.uei ?? "",
    cageCode: account.cAGECode ?? account.cageCode ?? "",
    primaryNaics: account.primaryNAICS ?? account.primaryNaics ?? "",
    active: account.active ?? String(account.clientStatus ?? "").toLowerCase() !== "inactive",
  };
}

async function requestClient(path = "", options = {}) {
  const response = await fetch(`/api/clients${path}`, {
    ...options,
    headers: { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  if (!response.ok) throw new Error(`Liferay client request failed (${response.status})`);
  if (response.status === 204) return null;
  return response.json();
}

function toFormValues(account) {
  return {
    ...account,
    uei: account.uEI ?? account.uei ?? "",
    cageCode: account.cAGECode ?? account.cageCode ?? "",
    primaryNaics: account.primaryNAICS ?? account.primaryNaics ?? "",
    pocFirstName: account.contactFirstName ?? account.pocFirstName ?? "",
    pocLastName: account.contactLastName ?? account.pocLastName ?? "",
    pocEmail: account.contactEmail ?? account.pocEmail ?? "",
    pocPhone: account.officeNumber ?? account.pocPhone ?? "",
    businessOverview: account.companyDescription ?? account.businessOverview ?? "",
    address: account.addressLine1 ?? account.address ?? "",
  };
}

function toLiferayPayload(values) {
  return {
    accountType: values.accountType,
    enterprise: values.enterprise,
    organizationName: values.organizationName,
    subDomain: values.subDomain,
    accountExecutive: values.accountExecutive,
    customerSuccess: values.customerSuccess,
    website: values.website,
    uEI: values.uei,
    cAGECode: values.cageCode,
    primaryNAICS: values.primaryNaics,
    contactFirstName: values.pocFirstName,
    contactLastName: values.pocLastName,
    contactEmail: values.pocEmail,
    officeNumber: values.pocPhone,
    companyDescription: values.businessOverview,
    addressLine1: values.address,
  };
}

export async function getAccounts({ type, page, pageSize }) {
  const fetchPage = async (apiPage) => {
    const response = await fetch(`/api/clients?page=${apiPage}&pageSize=200`, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Could not load clients (${response.status})`);
    return response.json();
  };

  const firstPage = await fetchPage(1);
  const firstEntries = Array.isArray(firstPage) ? firstPage : firstPage.items ?? firstPage.data ?? [];
  // Liferay Headless Object responses expose the final page as `lastPage`.
  const lastPage = firstPage.lastPage ?? firstPage.pageCount ?? 1;
  const rest = await Promise.all(Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => fetchPage(i + 2)));
  const entries = firstEntries.concat(...rest.map((payload) =>
    Array.isArray(payload) ? payload : payload.items ?? payload.data ?? []));
  const list = entries.map(toRow).filter((account) => !account.accountType || account.accountType === type);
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
  const nextStatus = String(account.clientStatus ?? "").toLowerCase() === "inactive" ? "Active" : "Inactive";
  return requestClient(`/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ clientStatus: nextStatus }),
  });
}
