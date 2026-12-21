const savedFilters = new Map();
 
function getScope(accountCode, pageTitle) {
  if (!accountCode || !pageTitle) {
    throw new Error("Account and page are required.");
  }
 
  return JSON.stringify([accountCode, pageTitle]);
}
 
export async function getSavedFilters(accountCode, pageTitle) {
  const scope = getScope(accountCode, pageTitle);
 
  return structuredClone(savedFilters.get(scope) || []);
}
 
export async function saveLeadFilter(accountCode, payload) {
  const scope = getScope(accountCode, payload.pageTitle);
 
  const filterName = payload.filterName.trim();
 
  if (!filterName) {
    throw new Error("Please enter a filter name.");
  }
 
  const records = savedFilters.get(scope) || [];
 
  const alreadyExists = records.some(
    (item) =>
      item.filterName.toLowerCase() ===
      filterName.toLowerCase()
  );
 
  if (alreadyExists) {
    throw new Error("A filter with this name already exists.");
  }
 
  const newFilter = {
    id: crypto.randomUUID(),
    filterName,
    pageTitle: payload.pageTitle,
    filters: structuredClone(payload.filters),
    dateCreated: new Date().toISOString(),
  };
 
  savedFilters.set(scope, [...records, newFilter]);
 
  return structuredClone(newFilter);
}
 
export async function deleteSavedFilter(
  accountCode,
  pageTitle,
  filterId
) {
  const scope = getScope(accountCode, pageTitle);
 
  const records = savedFilters.get(scope) || [];
 
  savedFilters.set(
    scope,
    records.filter((item) => item.id !== filterId)
  );
 
  return { success: true };
}
 