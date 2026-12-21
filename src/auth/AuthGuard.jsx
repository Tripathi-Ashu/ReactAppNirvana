import { useEffect, useReducer, useRef } from "react";
import { useAuth } from "react-oidc-context";
import {
  isLiferayHopInProgress,
  startLiferayHop,
  startLiferaySessionKeepAlive,
} from "./liferaySession";

function currentReturnPath() {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function AuthGuard({ children }) {
  const auth = useAuth();
  const hasAttemptedSignin = useRef(false);
  const [, rerender] = useReducer((n) => n + 1, 0);

  // Check karein ki user authenticated hai + JWT access_token maujood hai + expired nahi hai
  const hasValidToken = Boolean(
    auth.isAuthenticated &&
    auth.user?.access_token &&
    !auth.user?.expired
  );

  useEffect(() => {
    if (
      !auth.isLoading &&
      !hasValidToken &&
      !auth.activeNavigator &&
      !auth.error &&
      !hasAttemptedSignin.current
    ) {
      hasAttemptedSignin.current = true;
      auth.signinRedirect({ state: { returnTo: currentReturnPath() } });
    }
  }, [auth, hasValidToken]);

  // Agar app chalte-chalte token expire ho jaye aur silent renew fail ho, toh re-login karwayein
  useEffect(() => {
    return auth.events.addAccessTokenExpired(() => {
      auth.signinRedirect({ state: { returnTo: currentReturnPath() } });
    });
  }, [auth]);

   useEffect(() => {
    if (hasValidToken && isLiferayHopInProgress()) {
      startLiferayHop().then((started) => {
        if (!started) rerender();
      });
    }
  }, [hasValidToken]);

   useEffect(() => {
     if (!hasValidToken) return;
     return startLiferaySessionKeepAlive();
   }, [hasValidToken]);

  if (auth.isLoading || auth.activeNavigator) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100vh" }}>
        <p>Checking authentication...</p>
      </div>
    );
  }

  if (auth.error) {
    return (
      <div style={{ textAlign: "center", marginTop: "4rem" }}>
        <h2>Authentication Error</h2>
        <p>{auth.error.message}</p>
        <button onClick={() => auth.signinRedirect({ state: { returnTo: currentReturnPath() } })}>
          Retry Login
        </button>
      </div>
    );
  }

  if (!hasValidToken) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100vh" }}>
        <p>Redirecting to Keycloak...</p>
      </div>
    );
  }

   if (isLiferayHopInProgress()) {
    return (
      <div style={{ display: "grid", placeItems: "center", height: "100vh" }}>
        <p>Signing you in to Liferay...</p>
      </div>
    );
  }

  return children;
}
