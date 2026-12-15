const updatesByType = new Map();
const deletedIdsByType = new Map();
const permissionsByRequest = new Map();

export function getAdministrationRequests(type, initialRequests) {
  const updates = updatesByType.get(type) ?? new Map();
  const deletedIds = deletedIdsByType.get(type) ?? new Set();

  return initialRequests
    .filter((request) => !deletedIds.has(request.id))
    .map((request) => updates.get(request.id) ?? request);
}

export function saveAdministrationRequest(type, request) {
  const updates = updatesByType.get(type) ?? new Map();
  updates.set(request.id, request);
  updatesByType.set(type, updates);
}

export function deleteAdministrationRequest(type, id) {
  const deletedIds = deletedIdsByType.get(type) ?? new Set();
  deletedIds.add(id);
  deletedIdsByType.set(type, deletedIds);
  permissionsByRequest.delete(`${type}:${id}`);
}

export function getAdministrationPermissions(type, id) {
  return permissionsByRequest.get(`${type}:${id}`) ?? null;
}

export function saveAdministrationPermissions(type, id, permissions) {
  permissionsByRequest.set(`${type}:${id}`, permissions);
}
