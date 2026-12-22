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
  webContentNew:
    "/group/govcon360/~/control_panel/manage?p_p_id=com_liferay_journal_web_portlet_JournalPortlet&p_p_lifecycle=0&p_p_state=maximized&_com_liferay_journal_web_portlet_JournalPortlet_mvcRenderCommandName=%2Fjournal%2Fedit_article&_com_liferay_journal_web_portlet_JournalPortlet_redirect=https%3A%2F%2Fapp.react.local.com%2Fweb-content&_com_liferay_journal_web_portlet_JournalPortlet_backURL=https%3A%2F%2Fapp.react.local.com%2Fweb-content&_com_liferay_journal_web_portlet_JournalPortlet_backURLTitle=Back+to+app&_com_liferay_journal_web_portlet_JournalPortlet_ddmStructureId=41941&_com_liferay_journal_web_portlet_JournalPortlet_folderId=0&_com_liferay_journal_web_portlet_JournalPortlet_groupId=34208&_com_liferay_journal_web_portlet_JournalPortlet_showSelectFolder=false",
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
 
 