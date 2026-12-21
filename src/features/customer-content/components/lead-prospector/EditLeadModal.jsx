import { useEffect, useRef, useState } from "react";
import LeadDescription from "./LeadDescription";
import {
  leadCategoryConfig,
} from "../../config/leadProspectorConfig";
import RemoveLeadModal from "./RemoveLeadModal";
export default function EditLeadModal({
  lead,
  groups = [],
  onClose,
  onSave,
  onRemove,
}) {
  const dialogRef = useRef(null);

  const [status, setStatus] = useState(lead.status);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);

  const hasChanges = status !== lead.status;

  const categoryLabel =
    leadCategoryConfig[lead.category]?.label ||
    lead.categoryLabel ||
    lead.category;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  async function handleSave() {
    if (!hasChanges || saving) return;

    setSaving(true);
    setError("");

    try {
      await onSave(lead.id, status);
      onClose();
    } catch (err) {
      setError(err.message || "Unable to update lead.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      await onRemove(lead.id);
      onClose();
    } catch (err) {
      setError(err.message || "Unable to remove lead.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-lead-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-32px)] max-w-[800px] overflow-y-auto rounded-[24px] border-0 bg-white p-0 text-[#374151] shadow-2xl backdrop:bg-[#111827]/30"
    >
      {/* Modal header */}
      <div className="relative border-b border-[#DCE5EA] px-6 pb-9 pt-7 sm:px-8">

        <button
          type="button"
          aria-label="Close edit lead modal"
          disabled={saving}
          onClick={onClose}
          className="absolute right-6 top-5 text-xl text-[#3064E8]"
        >
          ×
        </button>

        <div className="flex flex-wrap items-center gap-1 pr-8">
          <span className="rounded-full border border-[#F0DDB7] bg-[#FFF8ED] px-3 py-1 text-sm font-semibold text-[#B45328]">
            {categoryLabel}
          </span>

          <span className="rounded-full border border-[#E5E7EB] bg-[#F8F8F8] px-3 py-1 text-sm">
            {lead.noticeType?.replace(/\s*\([^)]*\)$/, "")}
          </span>
        </div>

        <h2
          id="edit-lead-title"
          className="mt-2 break-words text-xl font-semibold leading-7"
        >
          {lead.title}
        </h2>
      </div>

      {/* Modal body */}
      <div className="grid grid-cols-1 items-start gap-6 px-6 py-6 sm:grid-cols-[1.4fr_1fr] sm:px-8">

        {/* Lead summary */}
        <div className="min-w-0 rounded-[18px] border border-[#E5E7EB] p-4 shadow-sm">

          <h3 className="break-words text-base font-semibold leading-6 text-[#4B5563]">
            {lead.title}
          </h3>

          <LeadDescription
            description={lead.description}
            className="mt-2 line-clamp-5 cursor-default text-base leading-6 text-[#4B5563]"
          />

          <p className="mt-1 break-words text-base leading-6">
            <strong>Agency:</strong> {lead.agency}
          </p>

          <p className="break-words text-base leading-6">
            <strong>Location:</strong> {lead.location}
          </p>
        </div>

        {/* Status dropdown */}
        <div className="min-w-0">

          <label
            htmlFor="lead-workspace-status"
            className="mb-1 block text-sm font-medium text-[#111827]"
          >
            Lead Workspace Status
          </label>

          <select
            id="lead-workspace-status"
            value={status}
            disabled={saving || confirmRemove}
            onChange={(event) => setStatus(event.target.value)}
            className="h-11 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {groups.map((group) => (
              <option key={group.key} value={group.key}>
                {group.label}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* Error message */}
      {error && !confirmRemove && (
        <p
          role="alert"
          className="px-8 pb-4 text-sm text-red-600"
        >
          {error}
        </p>
      )}

      {/* Remove confirmation */}
      {/* {confirmRemove && (
        <div className="mx-6 mb-4 rounded-lg border border-red-200 bg-red-50 p-4 sm:mx-8">

          <p className="text-sm text-red-700">
            Are you sure you want to remove this lead
            from the workspace?
          </p>

          <div className="mt-3 flex flex-wrap gap-2">

            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmRemove(false)}
              className="rounded-lg border bg-white px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleRemove}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Removing..." : "Remove Lead"}
            </button>

          </div>
        </div>
      )} */}

      {/* Modal footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DCE5EA] px-6 py-6 sm:px-8">

        <button
  type="button"
  disabled={saving || confirmRemove}
  onClick={() => {
    setError("");
    setConfirmRemove(true);
  }}
  className="text-sm font-semibold text-[#3064E8] hover:underline disabled:opacity-50"
>
  Remove Lead
</button>

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-[#D1D5DB] bg-white px-5 py-3 text-sm font-semibold shadow-md"
          >
            Close
          </button>

          <button
            type="button"
            disabled={!hasChanges || saving || confirmRemove}
            onClick={handleSave}
            className="rounded-lg bg-[#FFD600] px-5 py-3 text-sm font-semibold text-[#111827] shadow-md hover:bg-[#F2C900] disabled:cursor-not-allowed disabled:bg-[#FFF099] disabled:text-[#9CA3AF]"
          >
            {saving && !confirmRemove
              ? "Saving..."
              : "Save Lead Updates"}
          </button>

        </div>
      </div>
      {confirmRemove && (
  <RemoveLeadModal
    removing={saving}
    error={error}
    onClose={() => {
      setConfirmRemove(false);
      setError("");
    }}
    onConfirm={handleRemove}
  />
)}
    </dialog>
  );
}