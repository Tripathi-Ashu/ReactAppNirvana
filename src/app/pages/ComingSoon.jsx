

export default function ComingSoon({ title = "This page" }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-8 py-16 text-center shadow-sm">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-blue-700">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM8 9h8M8 13h5" strokeLinecap="round" /></svg>
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">GovCon360 workspace</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">We’re getting this section ready. Check back soon for tools and insights to support your government contracting work.</p>
      <span className="mt-6 inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">Coming soon</span>
    </section>
  );
}
