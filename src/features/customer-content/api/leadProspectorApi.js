import {
  mapLead,
  mapLeadResponse,
} from "../utils/leadProspectorMapper";
 
const API_URL = "/lead-api/leadworkspaceitems";
 
// Convert React status into Liferay status
const LIFERAY_STATUS_MAP = {
  "in-evaluation": "InEvaluation",
  "save-for-later": "SaveForLater",
  "contender-now": "ContenderNow",
  "plans-to-pursue": "PlansToPursue",
};
 
// Validate account reference code
function validateAccount(accountCode) {
  if (!accountCode) {
    throw new Error("Account reference code is required.");
  }
}
 
// Validate lead ID
function validateLeadId(leadId) {
  if (leadId == null || String(leadId).trim() === "") {
    throw new Error("Lead ID is required.");
  }
}
 
// Common API request function
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
 
    headers: {
      Accept: "application/json",
 
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
 
      ...options.headers,
    },
  });
 
  if (!response.ok) {
    throw new Error(
      `Liferay API request failed (${response.status}).`
    );
  }
 
  return response.json();
}
 
// Common PATCH function
async function patchLead(accountCode, leadId, body) {
  validateAccount(accountCode);
  validateLeadId(leadId);
 
  const response = await request(
    `${API_URL}/${encodeURIComponent(leadId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
 
  return mapLead(response);
}
 
// GET all leads with pagination
export async function getAllLeads(accountCode) {
  validateAccount(accountCode);
 
  const allLeads = new Map();
 
  let page = 1;
  let lastPage;
 
  do {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: "100",
    });
 
    const response = await request(
      `${API_URL}/?${params.toString()}`
    );
 
    const mapped = mapLeadResponse(response);
 
    mapped.data.forEach((lead) => {
      allLeads.set(lead.id, lead);
    });
 
    lastPage = mapped.lastPage;
 
    page += 1;
  } while (page <= lastPage);
 
  const data = Array.from(allLeads.values());
 
  return {
    data,
    totalElements: data.length,
  };
}
 
// GET all Find & Nurture leads
export async function getFindAndNurtureLeads(
  accountCode
) {
  return getAllLeads(accountCode);
}
 
// GET only workspace leads
export async function getLeadWorkspace(accountCode) {
  const response = await getAllLeads(accountCode);
 
  const data = response.data.filter(
    (lead) => lead.isWorkspaceItem === true
  );
 
  return {
    data,
    totalElements: data.length,
  };
}
 
// ADD lead to workspace
export async function addLeadToWorkspace(
  accountCode,
  leadId
) {
  return patchLead(accountCode, leadId, {
    isWorkspaceItem: true,
  });
}
 
// UPDATE lead workspace status
export async function updateLeadStatus(
  accountCode,
  leadId,
  status
) {
  const liferayStatus = LIFERAY_STATUS_MAP[status];
 
  if (!liferayStatus) {
    throw new Error("Invalid lead workspace status.");
  }
 
  return patchLead(accountCode, leadId, {
    leadWorkspaceStatus: {
      key: liferayStatus,
    },
  });
}
 
// REMOVE lead from workspace
export async function removeLeadFromWorkspace(
  accountCode,
  leadId
) {
  const lead = await patchLead(accountCode, leadId, {
    isWorkspaceItem: false,
  });
 
  return {
    success: true,
    id: lead.id,
    lead,
  };
}
 
// Common category filtering function
async function getLeadsByCategory(accountCode, category) {
  const response = await getAllLeads(accountCode);
 
  const data = response.data.filter(
    (lead) => lead.category === category
  );
 
  return {
    data,
    totalElements: data.length,
  };
}
 
export async function getProcurementNotices(accountCode) {
  return getLeadsByCategory(
    accountCode,
    "procurement-notices"
  );
}
 
export async function getSamGovLeads(accountCode) {
  return getLeadsByCategory(
    accountCode,
    "sam-gov"
  );
}
 
export async function getRecompetes(accountCode) {
  return getLeadsByCategory(
    accountCode,
    "recompetes"
  );
}
 
