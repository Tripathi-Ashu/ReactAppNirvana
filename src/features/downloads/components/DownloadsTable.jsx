function FileBadge({ type }) {
  const style = type === "PDF" ? "bg-red-50 text-red-700" : type === "CSV" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700";
  return <span className={`grid h-10 w-10 place-items-center rounded-lg text-[10px] font-bold ${style}`}>{type}</span>;
}

export default function DownloadsTable({ downloads, onDownload, onDelete, deletingId }) {
  if (!downloads.length) return <div className="px-6 py-14 text-center text-sm text-slate-500">No downloads in this status.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr><th className="px-5 py-3 font-semibold">File</th><th className="px-5 py-3 font-semibold">Created</th><th className="px-5 py-3 font-semibold">Size</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {downloads.map((file) => (
            <tr key={file.id}>
              <td className="px-5 py-4"><div className="flex items-center gap-3"><FileBadge type={file.type} /><span className="font-medium text-slate-800">{file.name}</span></div></td>
              <td className="px-5 py-4 text-slate-600">{file.createdAt}</td>
              <td className="px-5 py-4 text-slate-600">{file.size}</td>
              <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${file.status === "Completed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{file.status}</span></td>
              <td className="px-5 py-4"><div className="flex justify-end gap-2">
                <button type="button" onClick={() => onDownload(file)} disabled={file.status !== "Completed"} className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-300">Download</button>
                <button type="button" onClick={() => onDelete(file)} disabled={deletingId === file.id} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50" aria-label={`Delete ${file.name}`}>Delete</button>
              </div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
