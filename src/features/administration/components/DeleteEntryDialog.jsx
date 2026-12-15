export default function DeleteEntryDialog({ onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-entry-title"
        aria-describedby="delete-entry-description"
        className="w-full max-w-[760px] rounded-[24px] bg-white p-5 shadow-2xl sm:p-8"
      >
        <div className="flex items-center justify-between bg-rose-50 px-3 py-1">
          <h2 id="delete-entry-title" className="flex items-center gap-3 text-xl font-semibold text-slate-800">
            <span aria-hidden="true">!</span>
            Delete Entry
          </h2>
          <button type="button" onClick={onCancel} aria-label="Close delete confirmation" className="text-3xl leading-none text-slate-900">
            ×
          </button>
        </div>
        <p id="delete-entry-description" className="mt-2 text-base text-slate-600">
          It may affect many records. Are you sure you want to delete this entry?
        </p>
        <div className="mt-7 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="rounded-xl bg-blue-100 px-6 py-3 font-semibold text-slate-800 hover:bg-blue-200">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="rounded-xl bg-rose-600 px-6 py-3 font-semibold text-white shadow hover:bg-rose-700">
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}
