// // src/shared/api/gatewayClient.js
// // One place that talks to the Spring Cloud API Gateway (Spring Boot /api/** only, NOT Liferay).
// //
// // Flow (from the gateway README):
// //   1. POST {GATEWAY}/api/spend-insights/auth/token   with the Keycloak access token
// //        -> Spring Boot returns its own 30-min auth_token (+ refresh_token)
// //   2. every other call sends   Authorization: Bearer <auth_token>
// //
// // ASSUMPTIONS to confirm with the backend team (response JSON of the token call):
// //   field names are `auth_token` and `refresh_token`.
// import { getStoredAccessToken } from "../../auth/oidcConfig";

// // Empty (default) = same-origin: calls go to /api/... and the Vite proxy (vite.config.js) forwards
// // them to the gateway. Set a full URL (e.g. https://gateway.example.com) only for production.
// const GATEWAY = (import.meta.env.VITE_API_GATEWAY_URL ?? "").replace(/\/$/, "");
// const TOKEN_PATH = "/api/spend-insights/auth/token";
// const LIFETIME_MS = 25 * 60 * 1000; // auth_token lives 30 min; renew a bit early

// let session = null; // { authToken, expiresAt }  (in memory only, gone on reload)
// let pending = null; // shares one in-flight exchange between parallel calls

// function httpError(message, status) {
//   const err = new Error(message);
//   err.status = status; // callers can check err.status === 401
//   return err;
// }

// async function exchange() {
//   const keycloakToken = getStoredAccessToken();
//   if (!keycloakToken) throw new Error("Not logged in");

//   const res = await fetch(`${GATEWAY}${TOKEN_PATH}`, {
//     method: "POST",
//     headers: { Authorization: `Bearer ${keycloakToken}` },
//   });
//   if (!res.ok) throw httpError(`Token exchange failed (${res.status})`, res.status);

//   const data = await res.json();
//   session = { authToken: data.auth_token, expiresAt: Date.now() + LIFETIME_MS };
// }

// async function getAuthToken() {
//   if (session && Date.now() < session.expiresAt) return session.authToken;
//   pending ??= exchange().finally(() => { pending = null; });
//   await pending;
//   return session.authToken;
// }

// export async function gatewayFetch(path, options = {}, retry = true) {
//   const token = await getAuthToken();
//   const res = await fetch(`${GATEWAY}${path}`, {
//     ...options,
//     headers: { ...options.headers, Authorization: `Bearer ${token}` },
//   });

//   if (res.status === 401 && retry) {
//     session = null; // token rejected: get a fresh one and try once more
//     return gatewayFetch(path, options, false);
//   }
//   if (res.status === 503) throw httpError("Service is temporarily unavailable. Please retry shortly.", 503);
//   if (res.status === 429) throw httpError("Too many requests. Please wait a second.", 429);
//   if (!res.ok) throw httpError(`Request failed (${res.status})`, res.status);
//   return res;
// }

// export async function gatewayJson(path, options) {
//   return (await gatewayFetch(path, options)).json();
// }



// src/shared/api/gatewayClient.js

import { getStoredAccessToken } from "../../auth/oidcConfig";

// Empty means same-origin through the Vite proxy.
// Production can use a full gateway URL.
const GATEWAY = (
  import.meta.env.VITE_API_GATEWAY_URL ?? ""
).replace(/\/$/, "");

const TOKEN_PATH = "/api/spend-insights/auth/token";

const LIFETIME_MS = 25 * 60 * 1000;

let session = null;
let pending = null;

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Validate that API responses are JSON.
function isJsonResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json");
}

// Exchange Keycloak access token for Gateway auth token.
async function exchange() {
  const keycloakToken = getStoredAccessToken();

  if (!keycloakToken) {
    throw new Error("Not logged in. Please login again.");
  }

  const response = await fetch(
    `${GATEWAY}${TOKEN_PATH}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${keycloakToken}`,
        Accept: "application/json",
      },
    }
  );

  if (!response.ok) {
    throw httpError(
      `Token exchange failed (${response.status})`,
      response.status
    );
  }

  if (!isJsonResponse(response)) {
    throw new Error(
      "Token API returned HTML instead of JSON. Check API Gateway URL and Vite proxy."
    );
  }

  const data = await response.json();

  if (!data.auth_token) {
    throw new Error(
      "Gateway token missing. Expected response field: auth_token"
    );
  }

  session = {
    authToken: data.auth_token,
    expiresAt: Date.now() + LIFETIME_MS,
  };
}

// Get a valid Gateway token.
async function getAuthToken() {
  if (session && Date.now() < session.expiresAt) {
    return session.authToken;
  }

  if (!pending) {
    pending = exchange().finally(() => {
      pending = null;
    });
  }

  await pending;

  return session.authToken;
}

// Main API request function.
export async function gatewayFetch(
  path,
  options = {},
  retry = true
) {
  if (!path.startsWith("/api/")) {
    throw new Error(
      `Invalid API path: ${path}. Gateway requests must start with /api/.`
    );
  }

  const token = await getAuthToken();

  const url = `${GATEWAY}${path}`;

  console.log("[Gateway] Request:", url);

  const headers = new Headers(options.headers || {});

  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");

  const response = await fetch(url, {
    ...options,
    headers,
  });

  console.log("[Gateway] Response:", {
    url: response.url,
    status: response.status,
    contentType: response.headers.get("content-type"),
  });

  // Retry authentication once.
  if (response.status === 401 && retry) {
    session = null;

    return gatewayFetch(path, options, false);
  }

  if (response.status === 503) {
    throw httpError(
      "Service temporarily unavailable. Please try again.",
      503
    );
  }

  if (response.status === 429) {
    throw httpError(
      "Too many requests. Please try again later.",
      429
    );
  }

  if (!response.ok) {
    throw httpError(
      `API request failed (${response.status})`,
      response.status
    );
  }

  // Detect Vite index.html fallback.
  if (!isJsonResponse(response)) {
    throw new Error(
      `Expected JSON but received ${
        response.headers.get("content-type") || "unknown content type"
      }. The request may be reaching the React/Vite server instead of the API Gateway.`
    );
  }

  return response;
}

// JSON helper.
export async function gatewayJson(path, options = {}) {
  const response = await gatewayFetch(path, options);

  return response.json();
}

// Optional POST helper.
export async function gatewayPost(path, body) {
  return gatewayJson(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

// Optional GET helper.
export async function gatewayGet(path) {
  return gatewayJson(path, {
    method: "GET",
  });
}
