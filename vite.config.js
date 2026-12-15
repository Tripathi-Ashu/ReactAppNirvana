import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { loadEnv } from "vite";
import { Buffer } from "node:buffer";
import process from "node:process";

function liferayProxy(env) {
  const username = env.LIFERAY_USERNAME;
  const password = env.LIFERAY_PASSWORD;
  const authorization = username && password
    ? `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`
    : undefined;

  return {
    target: env.LIFERAY_BASE_URL || "http://192.168.1.8:8080",
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/clients\/?/, "/o/c/clients/"),
    headers: authorization ? { Authorization: authorization } : {},
  };
}

function keycloakProxy(env) {
  return {
    target: env.KEYCLOAK_PROXY_TARGET,
    changeOrigin: true,
  };
}

function apiGatewayProxy(env) {
  return {
    target: env.API_GATEWAY_BASE_URL || "https://smolder-felt-tip-curtly.ngrok-free.dev",
    changeOrigin: true,
    secure: true,
    headers: { "ngrok-skip-browser-warning": "true" },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const gatewayProxy = apiGatewayProxy(env);
  const proxy = {
    "/api/clients": liferayProxy(env),
    "/api/customer-content": { ...gatewayProxy },
    "/api/spend-insights": { ...gatewayProxy },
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
