// liferayAuth.js

// Authorization Code + PKCE (S256) against Liferay's own OAuth 2 server.

// Public client: NO client secret anywhere in this file.
 
import { LIFERAY, signInToLiferay } from "./liferaySession";

const CONFIG = {

  baseUrl: LIFERAY.baseUrl,

  clientId: "id-4f64bad7-98dd-bcee-7bbd-acf0f8dec2",   // use the full Client ID from Liferay

  redirectUri: `${window.location.origin}/liferay/callback`,

  scope: "",

};
 
// Access token lives in memory only (never localStorage).

let accessToken = null;

let expiresAt = 0;

let loginInProgress = false;
 
// ---------- PKCE helpers ----------
 
function base64Url(bytes) {

  return btoa(String.fromCharCode(...new Uint8Array(bytes)))

    .replace(/\+/g, "-")

    .replace(/\//g, "_")

    .replace(/=+$/, "");

}
 
function randomString(byteLength = 32) {

  return base64Url(crypto.getRandomValues(new Uint8Array(byteLength)));

}
 
async function challengeFor(verifier) {

  const digest = await crypto.subtle.digest(

    "SHA-256",

    new TextEncoder().encode(verifier)

  );

  return base64Url(digest);

}
 
// ---------- Step 1: send the user to Liferay ----------
 
export async function startLiferayLogin(returnPath = "/") {

  // Several components may call liferayFetch at the same moment.

  // Only the first one may start the login.

  if (loginInProgress) return;

  loginInProgress = true;
 
  const verifier = randomString(48);

  const state = randomString(16);
 
  sessionStorage.setItem("lf_pkce_verifier", verifier);

  sessionStorage.setItem("lf_pkce_state", state);

  sessionStorage.setItem("lf_return_path", returnPath);
 
  const params = new URLSearchParams({

    response_type: "code",

    client_id: CONFIG.clientId,

    redirect_uri: CONFIG.redirectUri,

    state,

    code_challenge: await challengeFor(verifier),

    code_challenge_method: "S256",

  });
 
  if (CONFIG.scope) params.set("scope", CONFIG.scope);
 
  await signInToLiferay(`${CONFIG.baseUrl}/o/oauth2/authorize?${params}`);

}
 
// ---------- Step 2: run on the /liferay/callback route ----------
 
export async function handleLiferayCallback() {

  const url = new URLSearchParams(window.location.search);
 
  if (url.get("error")) {

    throw new Error(`Liferay authorization failed: ${url.get("error")}`);

  }
 
  const expectedState = sessionStorage.getItem("lf_pkce_state");

  const verifier = sessionStorage.getItem("lf_pkce_verifier");
 
  if (!expectedState || url.get("state") !== expectedState || !verifier) {

    throw new Error("Invalid OAuth state; start the login again.");

  }
 
  const response = await fetch(`${CONFIG.baseUrl}/o/oauth2/token`, {

    method: "POST",

    headers: { "Content-Type": "application/x-www-form-urlencoded" },

    body: new URLSearchParams({

      grant_type: "authorization_code",

      client_id: CONFIG.clientId,

      code: url.get("code"),

      redirect_uri: CONFIG.redirectUri,

      code_verifier: verifier,

    }),

  });
 
  if (!response.ok) {

    throw new Error(`Token request failed: ${response.status}`);

  }
 
  const token = await response.json();
 
  accessToken = token.access_token;

  expiresAt = Date.now() + (token.expires_in - 30) * 1000;
 
  const returnPath = sessionStorage.getItem("lf_return_path") || "/";
 
  sessionStorage.removeItem("lf_pkce_verifier");

  sessionStorage.removeItem("lf_pkce_state");

  sessionStorage.removeItem("lf_return_path");
 
  return returnPath;

}
 
// ---------- Step 3: call the Objects API ----------
 
export function hasValidToken() {

  return Boolean(accessToken) && Date.now() < expiresAt;

}
 
export async function liferayFetch(path, options = {}) {

  if (!hasValidToken()) {

    // Token missing (page reload) or expired: run the flow.

    await startLiferayLogin(window.location.pathname + window.location.search);

    return new Promise(() => {}); // page is navigating away

  }
 
  const response = await fetch(`${CONFIG.baseUrl}${path}`, {

    ...options,

    headers: {

      Accept: "application/json",

      ...(options.headers || {}),

      Authorization: `Bearer ${accessToken}`,

    },

  });
 
  // Log in again once only, to avoid an endless redirect loop.

  if (response.status === 401 && !sessionStorage.getItem("lf_401")) {

    sessionStorage.setItem("lf_401", "1");

    accessToken = null;

    return liferayFetch(path, options);

  }
 
  if (!response.ok) {

    const error = new Error(`Liferay request failed (${response.status})`);

    error.status = response.status;

    error.body = await response.text();

    throw error;

  }
 
  sessionStorage.removeItem("lf_401");

  if (response.status === 204) return null;   // e.g. DELETE

  return response.json();

}
 