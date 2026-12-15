// openLiferaySso.js
// Reusable "open a Liferay page with SSO" helper.
// Submits the same POST that the "Sign In" button on Liferay's OpenID Connect
// form sends, so the user goes React -> Liferay -> Keycloak (existing session)
// -> Liferay page, already logged in.
 
const NS = "_com_liferay_login_web_portlet_LoginPortlet_";
 
const LIFERAY = {
  // Liferay's public address. When you move to the HTTPS proxy, change only
  // this one value (for example "https://liferay.react.local.com").
  baseUrl: "https://liferay.react.local.com",
 
  // Value of the <option> for your working OIDC provider. Your dropdown had
  // two entries named "Client to Keycloak" (38060 and 38545); use the one
  // that works.
  oAuthClientEntryId: "38060",
};
 
// Optional friendly names for pages you open often.
export const LIFERAY_PAGES = {
  blogs: "/web/govcon360/blogs-page",
  // reports: "/web/govcon360/reports-page",
};
 
// Only relative Liferay paths are accepted, so the redirect target can never
// be turned into an open redirect to another site.
function toLandingUrl(pathOrKey) {
  const path = LIFERAY_PAGES[pathOrKey] ?? pathOrKey;
 
  const isSafePath =
    typeof path === "string" &&
    path.startsWith("/") &&
    !path.startsWith("//") &&
    !path.includes("\\") &&
    !/^\/[a-z][a-z0-9+.-]*:/i.test(path);
 
  if (!isSafePath) {
    throw new Error(`Invalid Liferay path: ${path}`);
  }
 
  return `${LIFERAY.baseUrl}${path}`;
}
 
export function openLiferayWithSso(pathOrKey) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action =
    `${LIFERAY.baseUrl}/web/guest/sign-in/-/login/openid_connect_request` +
    "?p_p_state=maximized";
  form.style.display = "none";
 
  const fields = {
    [`${NS}formDate`]: String(Date.now()),
    [`${NS}saveLastPath`]: "false",
    [`${NS}redirect`]: toLandingUrl(pathOrKey),
    [`${NS}oAuthClientEntryId`]: LIFERAY.oAuthClientEntryId,
  };
 
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
 
  document.body.appendChild(form);
  form.submit();
}
 
// Usage in React:
//   import { openLiferayWithSso } from "./openLiferaySso";
//   <button onClick={() => openLiferayWithSso("blogs")}>Open Blogs</button>
//   <button onClick={() => openLiferayWithSso("/web/govcon360/other-page")}>
//     Open another page
//   </button>