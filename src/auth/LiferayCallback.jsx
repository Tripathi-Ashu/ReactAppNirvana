// LiferayCallback.jsx
// Page shown at /liferay/callback. Exchanges the one-time code from Liferay
// for an access token (via liferayAuth.js), then sends the user back to the
// page they were on.
//
// Place this file next to liferayAuth.js, for example in src/auth/.
// Uses the project's installed react-router package.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { handleLiferayCallback } from "./liferayAuth";

export default function LiferayCallback() {
  const navigate = useNavigate();

  // The one-time code can only be exchanged once. React Strict Mode runs
  // effects twice in development, so this guard stops a second exchange.
  const started = useRef(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    handleLiferayCallback()
      .then((returnPath) => navigate(returnPath, { replace: true }))
      .catch((e) => setError(e.message));
  }, [navigate]);

  if (error) {
    return (
      <div>
        <p>Sign-in failed: {error}</p>
        <a href="/">Try again</a>
      </div>
    );
  }

  return <p>Signing you in...</p>;
}
