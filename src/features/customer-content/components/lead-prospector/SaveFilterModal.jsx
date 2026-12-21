import { useState, useEffect, useRef } from "react";

export default function SaveFilterModal({
  pageTitle,
  filters,
  owner = null,
  peopleWithAccess = [],
  onClose,
  onSave,
  onAddPeople,
  onManageFilters,
  saveEnabled = false,
  canManagePeople = false,
}) {
  const [filterName, setFilterName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dialogRef = useRef(null);

  const canSave =
    saveEnabled &&
    typeof onSave === "function" &&
    filterName.trim() !== "" &&
    !saving;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  async function handleSave(event) {
    event.preventDefault();

    if (!canSave) return;

    setSaving(true);
    setError("");

    try {
      await onSave({
        filterName: filterName.trim(),
        pageTitle,
        filters,
        peopleWithAccess,
      });

      onClose();
    } catch (err) {
      setError(
        err.message || "Unable to save filter."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="save-filter-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[640px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-[26px] bg-white p-0 text-[#111827] shadow-2xl backdrop:bg-black/30"
    >
      <form onSubmit={handleSave}>

        {/* Header */}
        <div className="flex flex-wrap items-center gap-5 border-b border-[#D5E3FA] px-5 py-7">

          <h2
            id="save-filter-title"
            className="text-xl font-semibold"
          >
            Save Filter
          </h2>

          <span className="rounded-full border border-[#C7E7F4] bg-[#EDF7FC] px-3 py-1.5 text-sm font-medium text-[#2563EB]">
            {pageTitle}
          </span>

          <button
            type="button"
            aria-label="Close Save Filter"
            onClick={onClose}
            className="ml-auto text-2xl text-black"
          >
            ×
          </button>
        </div>

        {/* Modal content */}
        <div className="space-y-5 px-7 py-8">

          {/* Filter name */}
          <div>
            <label
              htmlFor="saved-filter-name"
              className="mb-2 block text-[15px] font-medium"
            >
              Saved Filter Name
            </label>

            <input
              id="saved-filter-name"
              type="text"
              value={filterName}
              onChange={(event) =>
                setFilterName(event.target.value)
              }
              placeholder="Give this saved filter a name"
              className="h-12 w-full rounded-lg border border-[#D1D5DB] bg-white px-4 text-base outline-none focus:border-blue-500"
            />
          </div>

          {/* People with access */}
          <div className="rounded-[24px] bg-[#F5F5F5] p-5 shadow-sm">

            <h3 className="mb-4 text-lg font-semibold">
              People With Access
            </h3>

            {/* Owner */}
            <div className="flex items-center gap-3">
              <UserIcon />

              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">
                  {owner?.name || "Current User"} (you)
                </p>

                <p className="break-all text-sm text-[#4B5563]">
                  {owner?.email ||
                    "Account information pending"}
                </p>
              </div>

              <span className="text-sm font-medium">
                Owner
              </span>
            </div>

            {/* Additional people */}
            {peopleWithAccess.map((person) => (
              <div
                key={person.id}
                className="mt-4 flex items-center gap-3"
              >
                <UserIcon />

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {person.name}
                  </p>

                  <p className="break-all text-sm text-[#4B5563]">
                    {person.email}
                  </p>
                </div>

                <span className="text-sm">
                  {person.role}
                </span>
              </div>
            ))}

            <hr className="my-5 border-[#D1D5DB]" />

            <button
              type="button"
              onClick={onAddPeople}
              disabled={
                !canManagePeople ||
                typeof onAddPeople !== "function"
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#DEEBFC] px-5 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="text-xl">+</span>
              Add People
            </button>

            {!canManagePeople && (
              <p className="mt-2 text-sm text-[#EF4444]">
                People access integration is not available yet.
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-red-600"
            >
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-center gap-5 border-t border-[#D5E3FA] px-6 py-6">

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-3 text-base font-semibold text-[#4B5563] hover:underline"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onManageFilters}
            disabled={
              typeof onManageFilters !== "function"
            }
            className="inline-flex items-center gap-2 py-3 text-base font-semibold text-[#4B5563] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Manage Saved Filters
            <ExternalLinkIcon />
          </button>

          <button
            type="submit"
            disabled={!canSave}
            className="rounded-lg bg-[#3064E8] px-6 py-3 text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Filter"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function UserIcon() {
  return (
    <svg
      className="h-6 w-6 shrink-0 text-[#4B5563]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </svg>
  );
}

function ExternalLinkIcon() {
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
      <path d="M13 5h6v6m0-6-9 9" />
      <path d="M19 13v6H5V5h6" />
    </svg>
  );
}