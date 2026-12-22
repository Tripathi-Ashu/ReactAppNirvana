// liferaySession.js

// Creates (and ends) the user's Liferay BROWSER session from React.

//

// The Liferay session is a cookie that Liferay itself sets, so the browser has

// to visit Liferay. Two situations need it:

//   1. Right after a fresh Keycloak login ("hop"): React sends the browser through

//      Liferay's OpenID Connect sign-in. Keycloak already has the session, so there

//      is no prompt: React -> Liferay -> Keycloak -> Liferay -> back to React.

//   2. Whenever the user opens a Liferay page, ensuring the browser has a fresh
//      Liferay session even if its current JSESSIONID has expired.

//

// Why the background logout comes first: posting the Sign In form while a Liferay

// session already exists returns a 404, and an old session could even belong to

// the previous user of this browser. So any existing Liferay session is ended

// right before signing in.
 
const NS = "_com_liferay_login_web_portlet_LoginPortlet_";
 
const HOP_KEY = "liferayHopState"; // sessionStorage: pending | running | done

const HOP_AT_KEY = "liferayHopAt"; // sessionStorage: when the last hop started

const FLAG_KEY = "liferaySsoStartedAt"; // legacy localStorage marker, cleared on logout
 
export const LIFERAY = {

  baseUrl:
    import.meta.env.VITE_LIFERAY_BASE_URL?.replace(/\/$/, "") ||
    "https://liferay.react.local.com",
 
  // Value of the <option> for your working OIDC provider.

  // Your dropdown had two entries named "Client to Keycloak" (38060, 38545).

  oAuthClientEntryId: import.meta.env.VITE_LIFERAY_OAUTH_CLIENT_ENTRY_ID || "38060",
 
  sessionRefreshIntervalMs: 15 * 60 * 1000,

  sessionRefreshPath: "/c/portal/extend_session",

  // Never start two hops closer together than this (loop guard).

  hopMinGapMs: 15 * 1000,

};
 
// ---------------------------------------------------------------- helpers
 
// Only relative Liferay paths are accepted (no open redirects).

export function toLiferayUrl(path) {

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
 
function safeGet(storage, key) {

  try {

    return window[storage].getItem(key);

  } catch {

    return null;

  }

}
 
function safeSet(storage, key, value) {

  try {

    window[storage].setItem(key, value);

  } catch {

    /* storage unavailable: behave as "unknown" */

  }

}
 
function safeRemove(storage, key) {

  try {

    window[storage].removeItem(key);

  } catch {

    /* ignore */

  }

}
 
export function clearLiferaySsoFlag() {

  safeRemove("localStorage", FLAG_KEY);

}

export function startLiferaySessionKeepAlive() {
  let lastRefreshAt = Date.now();
  let refreshInProgress = false;

  const refreshIfDue = async () => {
    if (
      refreshInProgress ||
      Date.now() - lastRefreshAt < LIFERAY.sessionRefreshIntervalMs
    ) {
      return;
    }

    refreshInProgress = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      console.info("Refreshing Liferay session.");
      await fetch(toLiferayUrl(LIFERAY.sessionRefreshPath), {
        method: "GET",
        mode: "no-cors",
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
      });
      lastRefreshAt = Date.now();
    } catch (error) {
      console.error("Liferay session keepalive request failed.", error);
    } finally {
      clearTimeout(timeout);
      refreshInProgress = false;
    }
  };

  const interval = setInterval(
    refreshIfDue,
    LIFERAY.sessionRefreshIntervalMs
  );
  document.addEventListener("visibilitychange", refreshIfDue);

  return () => {
    clearInterval(interval);
    document.removeEventListener("visibilitychange", refreshIfDue);
  };
}
 
// ---------------------------------------------------------------- sign in / sign out
 
// Ends the Liferay session of this browser in the background.

// Uses a normal GET to Liferay's sign-out URL with cookies (no-cors: the answer is

// not needed). Never throws, and gives up after timeoutMs so a slow Liferay can

// not block the login.

export async function endLiferaySession(timeoutMs = 4000) {

  const controller = new AbortController();

  const timer = setTimeout(() => controller.abort(), timeoutMs);
 
  try {

    await fetch(`${LIFERAY.baseUrl}/c/portal/logout`, {

      method: "GET",

      mode: "no-cors",

      credentials: "include",

      cache: "no-store",

      signal: controller.signal,

    });

  } catch {

    /* ignore: signing in afterwards still works, or the session was not there */

  } finally {

    clearTimeout(timer);

    clearLiferaySsoFlag();

  }

}
 
// Submits the same POST as the "Sign In" button of Liferay's OpenID Connect form.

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
 
// End any old session, then sign in through Keycloak. landingUrl is where the

// browser ends up afterwards (a Liferay page, or a React page for the hop).

export async function signInToLiferay(landingUrl) {

  await endLiferaySession();

  submitSignInForm(landingUrl);

}
 
// ---------------------------------------------------------------- the one-time hop after Keycloak login
 
// Called from oidcConfig.onSigninCallback, i.e. only after a real Keycloak login,

// not on page reloads or silent token renewals.

export function markLiferayHopPending() {

  safeSet("sessionStorage", HOP_KEY, "pending");

}
 
export function isLiferayHopInProgress() {

  const state = safeGet("sessionStorage", HOP_KEY);

  return state === "pending" || state === "running";

}
 
// Runs once when this module loads. If the page was left for the hop and we are

// back (a fresh page load), the hop is over: never repeat it.

export function settleLiferayHopAfterReturn() {

  if (safeGet("sessionStorage", HOP_KEY) === "running") {

    safeSet("sessionStorage", HOP_KEY, "done");

  }

}
 
// Returns true when the browser is on its way to Liferay (the page will navigate away).

export async function startLiferayHop() {

  if (safeGet("sessionStorage", HOP_KEY) !== "pending") return false;
 
  const lastHopAt = Number(safeGet("sessionStorage", HOP_AT_KEY));

  if (lastHopAt > 0 && Date.now() - lastHopAt < LIFERAY.hopMinGapMs) {

    safeSet("sessionStorage", HOP_KEY, "done"); // loop guard

    return false;

  }
 
  safeSet("sessionStorage", HOP_KEY, "running");

  safeSet("sessionStorage", HOP_AT_KEY, String(Date.now()));
 
  try {

    await signInToLiferay(window.location.href);

    return true;

  } catch {

    safeSet("sessionStorage", HOP_KEY, "done");

    return false;

  }

}
 
settleLiferayHopAfterReturn();
 
