import { liferayFetch } from "../../../auth/liferayAuth";
import { liferayObjectUrl } from "../../../shared/api/liferayApi";

const collection = import.meta.env.VITE_LIFERAY_DOWNLOADS_COLLECTION || "downloads";
const endpoint = liferayObjectUrl(collection);

function first(record, ...keys) {
  for (const key of keys) {
    if (record?.[key] !== undefined && record[key] !== null && record[key] !== "") return record[key];
  }
  return "";
}

export function mapDownloadRecord(record) {
  const fileName = String(first(record, "fileName", "name", "title") || "download");
  const exportedOnRaw = first(record, "exportedOn", "createdAt", "dateCreated", "dateCreatedAsDate");
  const date = exportedOnRaw ? new Date(exportedOnRaw) : null;
  const exportedOn = date && !Number.isNaN(date.valueOf())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date)
    : String(exportedOnRaw || "");
  const status = String(first(record, "status") || "Completed").toLowerCase();
  const bytes = Number(first(record, "sizeBytes", "fileSize"));
  const size = first(record, "size") || (bytes ? `${(bytes / 1024).toFixed(0)} KB` : "—");

  return {
    id: record.id ?? record.objectEntryId,
    client: String(first(record, "clientName", "client", "accountName") || "Nirvana Lab"),
    fileName,
    displayName: fileName.length > 20 ? `${fileName.slice(0, 17)}...` : fileName,
    extension: (fileName.split(".").pop() || "FILE").toUpperCase(),
    size,
    sourceModule: String(first(record, "sourceModule", "module") || "—"),
    exportedBy: String(first(record, "exportedBy", "creatorName") || "—"),
    exportedOn,
    displayDate: exportedOn.length > 20 ? `${exportedOn.slice(0, 17)}...` : exportedOn,
    records: Number(first(record, "records", "recordCount") || 0),
    progress: Number(first(record, "progress") || 0),
    status: status.includes("progress") || status === "pending" ? "inProgress" : "completed",
    downloadUrl: first(record, "downloadUrl", "fileUrl", "documentUrl"),
  };
}

export async function getDownloads() {
  const result = await liferayFetch(`${endpoint}?page=1&pageSize=200`);
  return (result?.items || result?.results || []).map(mapDownloadRecord);
}

export async function deleteDownload(id) {
  return liferayFetch(`${endpoint}/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function downloadFile(item) {
  if (!item.downloadUrl) throw new Error("This export has no download URL in Liferay.");
  return new URL(item.downloadUrl, import.meta.env.VITE_LIFERAY_BASE_URL || window.location.origin).href;
}
