// openLiferaySso.js
// Reusable "open a Liferay page with SSO" helper.
//
// First click (or after the remembered session window has passed):
//   POST the same form as Liferay's OpenID Connect "Sign In" button:
//   React -> Liferay -> Keycloak (existing session) -> Liferay page.
// Later clicks while the Liferay session should still be alive:
//   go straight to the Liferay page. Posting the sign-in form while already
//   signed in is what produced the 404.

import{
  clearLiferaySsoFlag,
  liferaySessionLooksAlive,
  markLiferaySession,
  signInToLiferay,
  toLiferayUrl,
} from "../../../auth/liferaySession";
 
// Optional friendly names for pages you open often.
export const LIFERAY_PAGES = {
  blogs: "/web/govcon360/blogs-page",
  // reports: "/web/govcon360/reports-page",
};

export { clearLiferaySsoFlag };

export async function openLiferayWithSso(pathOrKey) {
  const landingUrl = toLiferayUrl(LIFERAY_PAGES[pathOrKey] ?? pathOrKey);
 
  if (liferaySessionLooksAlive()) {
    markLiferaySession(); // each open keeps the window going
    window.location.assign(landingUrl);
    return;
  }

  await signInToLiferay(landingUrl);
}
 
// Usage in React:
//   import { openLiferayWithSso, clearLiferaySsoFlag } from "./openLiferaySso";
//   <button onClick={() => openLiferayWithSso("blogs")}>Open Blogs</button>
//   // in your logout handler: clearLiferaySsoFlag();
 
 