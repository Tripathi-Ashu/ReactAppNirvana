import { useEffect, useRef } from "react";

export default function RemoveLeadModal({
  onClose,
  onConfirm,
  removing = false,
  error = "",
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="remove-lead-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!removing) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-32px)] max-w-[580px] overflow-y-auto rounded-[24px] border-0 bg-white p-0 shadow-xl backdrop:bg-black/25"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#D1D5DB] px-5 py-6">

        <h2
          id="remove-lead-title"
          className="text-lg font-semibold text-[#111827]"
        >
          Remove Lead
        </h2>

        <button
          type="button"
          aria-label="Close confirmation"
          disabled={removing}
          onClick={onClose}
          className="text-2xl leading-none text-[#111827]"
        >
          ×
        </button>

      </div>

      {/* Confirmation message */}
      <div className="px-6 py-8">

        <p className="text-base leading-6 text-[#4B5563]">
          Are you sure you want to remove this lead
          from your Lead Workspace?
        </p>

        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}

      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#D1D5DB] px-6 py-6">

        <button
          type="button"
          disabled={removing}
          onClick={onClose}
          className="rounded-lg px-4 py-3 text-sm font-semibold text-[#374151] hover:bg-gray-50"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={removing}
          onClick={onConfirm}
          className="rounded-lg bg-[#FFD600] px-5 py-3 text-sm font-semibold text-[#111827] shadow-md hover:bg-[#F2C900] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {removing ? "Removing..." : "Yes, Remove"}
        </button>

      </div>
    </dialog>
  );
}