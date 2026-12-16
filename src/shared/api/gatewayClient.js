// src/shared/api/gatewayClient.js
// One place that talks to the Spring Cloud API Gateway (Spring Boot /api/** only, NOT Liferay).
//
// Flow (from the gateway README):
//   1. POST {GATEWAY}/api/spend-insights/auth/token   with the Keycloak access token
//        -> Spring Boot returns its own 30-min auth_token (+ refresh_token)
//   2. every other call sends   Authorization: Bearer <auth_token>
//
// ASSUMPTIONS to confirm with the backend team (response JSON of the token call):
//   field names are `auth_token` and `refresh_token`.
import { getStoredAccessToken } from "../../auth/oidcConfig";

// Empty (default) = same-origin: calls go to /api/... and the Vite proxy (vite.config.js) forwards
// them to the gateway. Set a full URL (e.g. https://gateway.example.com) only for production.
const GATEWAY = (import.meta.env.VITE_API_GATEWAY_URL ?? "").replace(/\/$/, "");
const TOKEN_PATH = "/api/spend-insights/auth/token";
const LIFETIME_MS = 25 * 60 * 1000; // auth_token lives 30 min; renew a bit early

let session = null; // { authToken, expiresAt }  (in memory only, gone on reload)
let pending = null; // shares one in-flight exchange between parallel calls

function httpError(message, status) {
  const err = new Error(message);
  err.status = status; // callers can check err.status === 401
  return err;
}

async function exchange() {
  const keycloakToken = getStoredAccessToken();
  if (!keycloakToken) throw new Error("Not logged in");

  const res = await fetch(`${GATEWAY}${TOKEN_PATH}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${keycloakToken}` },
  });
  if (!res.ok) throw httpError(`Token exchange failed (${res.status})`, res.status);

  const data = await res.json();
  session = { authToken: data.auth_token, expiresAt: Date.now() + LIFETIME_MS };
}

async function getAuthToken() {
  if (session && Date.now() < session.expiresAt) return session.authToken;
  pending ??= exchange().finally(() => { pending = null; });
  await pending;
  return session.authToken;
}

export async function gatewayFetch(path, options = {}, retry = true) {
  const token = await getAuthToken();
  const res = await fetch(`${GATEWAY}${path}`, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` },
  });

  if (res.status === 401 && retry) {
    session = null; // token rejected: get a fresh one and try once more
    return gatewayFetch(path, options, false);
  }
  if (res.status === 503) throw httpError("Service is temporarily unavailable. Please retry shortly.", 503);
  if (res.status === 429) throw httpError("Too many requests. Please wait a second.", 429);
  if (!res.ok) throw httpError(`Request failed (${res.status})`, res.status);
  return res;
}

export async function gatewayJson(path, options) {
  return (await gatewayFetch(path, options)).json();
}