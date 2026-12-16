import { StrictMode } from "react";

import { createRoot } from "react-dom/client";

import { AuthProvider } from "react-oidc-context";

import { oidcConfig } from "./auth/oidcConfig";

import App from "./app/App";

import "./index.css";
 
// Liferay's PKCE login returns to /liferay/callback with its own ?code=...

// Tell the Keycloak library to ignore that one page, so it doesn't try to

// treat Liferay's code as a Keycloak login. Keycloak login is unchanged

// everywhere else.

const isLiferayCallback = window.location.pathname === "/liferay/callback";
 
createRoot(document.getElementById("root")).render(
<StrictMode>
<AuthProvider {...oidcConfig} skipSigninCallback={isLiferayCallback}>
<App />
</AuthProvider>
</StrictMode>

);
 