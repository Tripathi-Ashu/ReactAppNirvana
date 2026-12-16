// Path of a Liferay Object collection, e.g. liferayObjectUrl("clients", "/12")
// -> "/o/c/clients/12". It is a Liferay-relative path: pass it to liferayFetch()
// (src/auth/liferayAuth.js), which adds the base URL and the PKCE Bearer token.
// Do NOT pass it to plain fetch().
export function liferayObjectUrl(collection, path = "") {
  return `/o/c/${collection}${path}`;
}