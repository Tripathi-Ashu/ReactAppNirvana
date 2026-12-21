import { useState, useEffect, useRef } from "react";

const exportFormats = [
  { label: "Excel", value: "xlsx" },
  { label: "CSV", value: "csv" },
  { label: "PDF", value: "pdf" },
];

const defaultFormatLimits = {
  xlsx: 5000,
  csv: null,
  pdf: null,
};

export default function ExportPopover({
  onClose,
  onExport,
  exportEnabled = false,
  totalRecords = 0,
  formatLimits = defaultFormatLimits,
}) {
  const [format, setFormat] = useState("xlsx");
  const [startRecord, setStartRecord] = useState("1");
  const [endRecord, setEndRecord] = useState("5000");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const popoverRef = useRef(null);

  const selectedFormat = exportFormats.find(
    (item) => item.value === format
  );

  const maxRecords = formatLimits[format];

  const start = Number(startRecord);
  const end = Number(endRecord);

  const isValidRange =
    startRecord.trim() !== "" &&
    endRecord.trim() !== "" &&
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 1 &&
    end >= start &&
    end <= totalRecords &&
    Number.isInteger(maxRecords) &&
    end <= maxRecords;

  const canExport =
    exportEnabled &&
    typeof onExport === "function" &&
    isValidRange &&
    !exporting;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        popoverRef.current &&
        !popoverRef.current.parentElement.contains(
          event.target
        )
      ) {
        onClose();
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose]);

  async function handleExport() {
    if (!canExport) return;

    setExporting(true);
    setError("");

    try {
      await onExport({
        format,
        startRecord: start,
        endRecord: end,
      });

      onClose();
    } catch (err) {
      setError(
        err.message || "Unable to export records."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label="Export records"
      className="absolute right-0 top-full z-40 mt-1 w-[440px] max-w-[calc(100vw-32px)] rounded-[22px] border-2 border-[#E3EDFC] bg-white p-6 shadow-lg"
    >
      <p className="mb-3 text-[16px] font-medium text-[#111827]">
        Number of records to be exported
      </p>

      {/* Record range */}
      <div className="flex items-center gap-4">
        <input
          type="number"
          min="1"
          aria-label="Starting record"
          value={startRecord}
          onChange={(event) =>
            setStartRecord(event.target.value)
          }
          className="h-12 w-full min-w-0 rounded-lg border border-[#D1D5DB] bg-white px-3 text-center text-[#6B7280] outline-none focus:border-blue-500"
        />

        <span className="text-[#374151]">-</span>

        <input
          type="number"
          min="1"
          aria-label="Ending record"
          value={endRecord}
          onChange={(event) =>
            setEndRecord(event.target.value)
          }
          className="h-12 w-full min-w-0 rounded-lg border border-[#D1D5DB] bg-white px-3 text-center text-[#6B7280] outline-none focus:border-blue-500"
        />
      </div>

      {/* Export formats */}
      <fieldset className="mt-5 flex flex-wrap items-center gap-6">
        <legend className="sr-only">
          Export format
        </legend>

        {exportFormats.map((item) => (
          <label
            key={item.value}
            className="flex cursor-pointer items-center gap-2 text-[16px] text-[#111827]"
          >
            <input
              type="radio"
              name="export-format"
              value={item.value}
              checked={format === item.value}
              onChange={() => setFormat(item.value)}
              className="h-5 w-5 accent-black"
            />

            {item.label}
          </label>
        ))}
      </fieldset>

      {/* Format note */}
      <p className="mt-3 text-[15px] text-[#6B7280]">
        <span className="font-semibold">Note:</span>{" "}

        {maxRecords
          ? `${selectedFormat.label} export records from 1 to ${maxRecords.toLocaleString("en-US")}.`
          : `${selectedFormat.label} export limit pending confirmation.`}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      <hr className="my-5 border-[#D1D5DB]" />

      {/* Footer buttons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-4 py-3 text-sm font-semibold text-[#374151] shadow-md"
        >
          <CancelIcon />
          Cancel
        </button>

        <button
          type="button"
          disabled={!canExport}
          onClick={handleExport}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#FFD600] px-3 py-3 text-sm font-semibold text-[#374151] shadow-md disabled:cursor-not-allowed disabled:opacity-40"
        >
          <DownloadIcon />

          {exporting ? "Exporting..." : "Export records"}
        </button>
      </div>
    </div>
  );
}

function CancelIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 9 6 6m0-6-6 6" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 18H6a5 5 0 0 1-1-9.9 7 7 0 0 1 13.5-1.2A5.5 5.5 0 0 1 19 18h-1" />
      <path d="M12 10v11m-4-4 4 4 4-4" />
    </svg>
  );
}