// openLiferaySso.js
// Reusable "open a Liferay page with SSO" helper.
//
// First click (or after the remembered session window has passed):
//   POST the same form as Liferay's OpenID Connect "Sign In" button:
//   React -> Liferay -> Keycloak (existing session) -> Liferay page.
// Later clicks while the Liferay session should still be alive:
//   go straight to the Liferay page. Posting the sign-in form while already
//   signed in is what produced the 404.
 
const NS = "_com_liferay_login_web_portlet_LoginPortlet_";
const SESSION_KEY = "liferaySsoStartedAt";
 
const LIFERAY = {
  baseUrl: "https://liferay.react.local.com",
 
  // Value of the <option> for your working OIDC provider.
  // Your dropdown had two entries named "Client to Keycloak" (38060, 38545).
  oAuthClientEntryId: "38060",
 
  // How long React assumes the Liferay session is alive after the last open.
  // Keep it BELOW Liferay's session timeout (default 30 minutes; check yours).
  sessionWindowMs: 20 * 60 * 1000,
};
 
// Optional friendly names for pages you open often.
export const LIFERAY_PAGES = {
  blogs: "/web/govcon360/blogs-page",
  // reports: "/web/govcon360/reports-page",
};
 
// Only relative Liferay paths are accepted (no open redirects).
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
 
function markSession() {
  try {
    localStorage.setItem(SESSION_KEY, String(Date.now()));
  } catch {
    /* storage unavailable: always use the sign-in POST */
  }
}
 
function sessionLooksAlive() {
  try {
    const startedAt = Number(localStorage.getItem(SESSION_KEY));
    return startedAt > 0 && Date.now() - startedAt < LIFERAY.sessionWindowMs;
  } catch {
    return false;
  }
}
 
// Call this from React's logout so the next open signs in again.
export function clearLiferaySsoFlag() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
 
function submitSignInForm(landingUrl) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action =
    `${LIFERAY.baseUrl}/web/guest/sign-in/-/login/openid_connect_request` +
    "?p_p_state=maximized";
  form.style.display = "none";
 
  const fields = {
    [`${NS}formDate`]: String(Date.now()),
    [`${NS}saveLastPath`]: "false",
    [`${NS}redirect`]: landingUrl,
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
 
export function openLiferayWithSso(pathOrKey) {
  const landingUrl = toLandingUrl(pathOrKey);
 
  if (sessionLooksAlive()) {
    markSession(); // each open keeps the Liferay session active
    window.location.assign(landingUrl);
    return;
  }
 
  markSession();
  submitSignInForm(landingUrl);
}
 
// Usage in React:
//   import { openLiferayWithSso, clearLiferaySsoFlag } from "./openLiferaySso";
//   <button onClick={() => openLiferayWithSso("blogs")}>Open Blogs</button>
//   // in your logout handler: clearLiferaySsoFlag();
 
 