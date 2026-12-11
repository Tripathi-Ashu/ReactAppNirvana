import { getDownloadFile, listDownloadRecords, removeDownloadRecord } from "../mocks/handlers";

// Swap these mock-backed functions for server requests when the downloads API is ready.
export const getDownloads = () => listDownloadRecords();
export const deleteDownload = (id) => removeDownloadRecord(id);
export const downloadFile = (id) => getDownloadFile(id);
