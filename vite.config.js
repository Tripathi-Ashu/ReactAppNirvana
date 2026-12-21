// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";
// import tailwindcss from "@tailwindcss/vite";
// import { loadEnv } from "vite";
// import { Buffer } from "node:buffer";
// import process from "node:process";

// function liferayProxy(env, collection) {
//   const username = env.LIFERAY_USERNAME;
//   const password = env.LIFERAY_PASSWORD;
//   const authorization = username && password
//     ? `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`
//     : undefined;

//   return {
//     target: env.LIFERAY_BASE_URL || "https://liferay.react.local.com",
//     changeOrigin: true,
//     secure: env.LIFERAY_PROXY_SECURE !== "false",
//     rewrite: (path) => path.replace(
//       new RegExp(`^/api/${collection}(?=/|\\?|$)`),
//       `/o/c/${collection}`
//     ),
//     headers: authorization ? { Authorization: authorization } : {},
//   };
// }

// function keycloakProxy(env) {
//   return {
//     target: env.KEYCLOAK_PROXY_TARGET,
//     changeOrigin: true,
//   };
// }

// function apiGatewayProxy(env) {
//   const target = env.API_GATEWAY_BASE_URL?.trim();
//   if (!target) {
//     throw new Error("API_GATEWAY_BASE_URL is required for the Vite API proxy");
//   }

//   return {
//     target,
//     changeOrigin: true,
//     secure: true,
//   };
// }

// export default defineConfig(({ mode }) => {
//   const env = loadEnv(mode, process.cwd(), "");
//   const gatewayProxy = apiGatewayProxy(env);
//   const proxy = {
//     "/api/clients": liferayProxy(env, "clients"),
//     "/api/blogs": liferayProxy(env, "blogs"),
//     "/api/customer-content": { ...gatewayProxy },
//     "/api/entities": { ...gatewayProxy },
//     "/api/spend-insights": { ...gatewayProxy },
//     "/keycloak": keycloakProxy(env),
//   };
//   return {
//     plugins: [react(), tailwindcss()],
//     server: {
//       host: true,
//       port: 5173,
//       allowedHosts: ["app.react.local.com"],
//       proxy,
//     },
//     preview: { proxy },
//   };
// });

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { Buffer } from "node:buffer";
import process from "node:process";

function liferayProxy(env, collection) {
  const username = env.LIFERAY_USERNAME;
  const password = env.LIFERAY_PASSWORD;
  const authorization = username && password
    ? `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`
    : undefined;

  return {
    target: env.LIFERAY_BASE_URL || "https://liferay.react.local.com",
    changeOrigin: true,
    secure: env.LIFERAY_PROXY_SECURE !== "false",
    rewrite: (path) => path.replace(
      new RegExp(`^/api/${collection}(?=/|\\?|$)`),
      `/o/c/${collection}`
    ),
    headers: authorization ? { Authorization: authorization } : {},
  };
}

// Lead Prospector Liferay proxy: /lead-api/leadworkspaceitems -> /o/c/leadworkspaceitems
function liferayLeadProxy(env) {
  const username = env.LIFERAY_LEAD_USERNAME;
  const password = env.LIFERAY_LEAD_PASSWORD;
  const authorization = username && password
    ? `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`
    : undefined;

  return {
    target: env.LIFERAY_LEAD_BASE_URL,
    changeOrigin: true,
    secure: false,
    rewrite: (path) => path.replace(/^\/lead-api/, "/o/c"),
    headers: {
      ...(authorization ? { Authorization: authorization } : {}),
      Accept: "application/json",
    },
  };
}

function keycloakProxy(env) {
  return {
    target: env.KEYCLOAK_PROXY_TARGET,
    changeOrigin: true,
  };
}

function apiGatewayProxy(env) {
  const target = env.API_GATEWAY_BASE_URL?.trim();
  if (!target) {
    throw new Error("API_GATEWAY_BASE_URL is required for the Vite API proxy");
  }

  return {
    target,
    changeOrigin: true,
    secure: true,
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const gatewayProxy = apiGatewayProxy(env);
  const proxy = {
    "/api/clients": liferayProxy(env, "clients"),
    "/api/blogs": liferayProxy(env, "blogs"),
    "/api/customer-content": { ...gatewayProxy },
    "/api/entities": { ...gatewayProxy },
    "/api/spend-insights": { ...gatewayProxy },
    "^/lead-api/leadworkspaceitems(?:/|$|\\?)": liferayLeadProxy(env),
    "/keycloak": keycloakProxy(env),
  };
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 5173,
      allowedHosts: ["app.react.local.com"],
      proxy,
    },
    preview: { proxy },
  };
});
