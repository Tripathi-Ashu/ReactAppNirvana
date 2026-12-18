import { WebStorageStateStore } from "oidc-client-ts";
import { markLiferayHopPending } from "./liferaySession";

const keycloakBaseUrl = (
  import.meta.env.VITE_KEYCLOAK_URL || `${window.location.origin}/keycloak`
).replace(/\/+$/, "");
const authority = `${keycloakBaseUrl}/realms/${import.meta.env.VITE_KEYCLOAK_REALM}`;
const client_id = import.meta.env.VITE_KEYCLOAK_CLIENT_ID;

export const oidcConfig = {
  authority,
  client_id,
  redirect_uri: window.location.origin,
  post_logout_redirect_uri: window.location.origin,
  response_type: "code",
  scope: "openid profile email",
  automaticSilentRenew: true,
  userStore: new WebStorageStateStore({ store: window.localStorage }),
  onSigninCallback: (user) => {
    const returnTo = user?.state?.returnTo;
    let callbackPath = window.location.pathname;

    if (typeof returnTo === "string") {
      try {
        const target = new URL(returnTo, window.location.origin);
        if (target.origin === window.location.origin) {
          callbackPath = `${target.pathname}${target.search}${target.hash}`;
        }
      } catch {
        // Ignore invalid state and continue at the current callback path.
      }
    }

    markLiferayHopPending();

    window.history.replaceState({}, document.title, callbackPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
  },
};

export function getStoredAccessToken() {
  const storageKey = `oidc.user:${authority}:${client_id}`;
  const raw = window.localStorage.getItem(storageKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw)?.access_token || null;
  } catch {
    return null;
  }
}
