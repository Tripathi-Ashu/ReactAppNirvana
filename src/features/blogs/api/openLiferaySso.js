// openLiferaySso.js
// Reusable "open a Liferay page with SSO" helper.
//
// Every click:
//   POST the same form as Liferay's OpenID Connect "Sign In" button:
//   React -> Liferay -> Keycloak (existing session) -> Liferay page.
// The old session is ended first because posting the sign-in form while already
// signed in is what produced the 404.

import {
  clearLiferaySsoFlag,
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

  await signInToLiferay(landingUrl);
}
 
// Usage in React:
//   import { openLiferayWithSso, clearLiferaySsoFlag } from "./openLiferaySso";
//   <button onClick={() => openLiferayWithSso("blogs")}>Open Blogs</button>
//   // in your logout handler: clearLiferaySsoFlag();
 
 