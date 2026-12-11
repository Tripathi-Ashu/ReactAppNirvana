export default function Pagination({ page, totalPages, onChange }) {
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i);
  const arrow = "h-6 w-[22px] cursor-pointer text-[19px] leading-none text-gray-600 disabled:cursor-default";

  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="First page" className={arrow} disabled={page === 1} onClick={() => onChange(1)}>«</button>
      <button type="button" aria-label="Previous page" className={arrow} disabled={page === 1} onClick={() => onChange(page - 1)}>‹</button>
      {pages.map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)}
          className={`h-6 min-w-[22px] cursor-pointer rounded text-[14px] ${n === page ? "bg-[#dbe9fe] text-[#1e40af]" : "text-gray-600"}`}>
          {n}
        </button>
      ))}
      <button type="button" aria-label="Next page" className={arrow} disabled={page === totalPages} onClick={() => onChange(page + 1)}>›</button>
      <button type="button" aria-label="Last page" className={arrow} disabled={page === totalPages} onClick={() => onChange(totalPages)}>»</button>
    </div>
  );
}
