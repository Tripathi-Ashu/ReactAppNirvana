export default function RequestActionsMenu({
  isOpen,
  onToggle,
  onView,
  onDelete,
  onPermissions,
  label,
}) {
  return (
    <>
      <button
        type="button"
        aria-label={`Actions for ${label}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={onToggle}
        className="grid h-8 w-8 place-items-center rounded text-[#1f3554] hover:bg-slate-100"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      {isOpen && (
        <div className="absolute right-2 top-10 z-10 w-48 rounded-md border border-slate-200 bg-white py-1 text-left shadow-lg" role="menu">
          <button type="button" onClick={onView} className="flex w-full items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-blue-50" role="menuitem">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            View
          </button>
          <button type="button" onClick={onDelete} className="flex w-full items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-blue-50" role="menuitem">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
            </svg>
            Delete
          </button>
          <button type="button" onClick={onPermissions} className="flex w-full items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-blue-50" role="menuitem">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="9" cy="7" r="4" />
              <path d="M2 21v-2a7 7 0 0 1 14 0v2M17 11h5v10h-8v-5" />
              <path d="M17 11V9a2 2 0 0 1 4 0v2" />
            </svg>
            Permissions
          </button>
        </div>
      )}
    </>
  );
}
