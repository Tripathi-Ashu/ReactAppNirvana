const downloads = [
  { id: "download-1", name: "Q4_Opportunity_Report.xlsx", type: "XLSX", size: "2.4 MB", createdAt: "Dec 08, 2026", status: "Completed" },
  { id: "download-2", name: "Agency_Contract_Data.csv", type: "CSV", size: "846 KB", createdAt: "Dec 07, 2026", status: "Completed" },
  { id: "download-3", name: "Market_Intelligence_Brief.pdf", type: "PDF", size: "—", createdAt: "Dec 08, 2026", status: "In Progress" },
];

export async function listDownloadRecords() {
  return downloads.map((download) => ({ ...download }));
}

export async function removeDownloadRecord(id) {
  const index = downloads.findIndex((download) => download.id === id);
  if (index < 0) throw new Error("Download was not found.");
  return downloads.splice(index, 1)[0];
}

export async function getDownloadFile(id) {
  const download = downloads.find((item) => item.id === id);
  if (!download) throw new Error("Download was not found.");
  return new Blob([`Sample file for ${download.name}\nThis is placeholder content.`], { type: "text/plain" });
}
