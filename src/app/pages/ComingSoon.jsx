import { Link } from "react-router";

export default function ComingSoon({ title, description }) {
  return (
    <section className="grid min-h-[min(620px,calc(100vh-190px))] place-items-center overflow-hidden bg-[radial-gradient(ellipse_at_top,_#eef4ff_0%,_#ffffff_56%)] px-5 py-12 sm:px-8">
      <div className="w-full max-w-[700px] rounded-[28px] border border-[#e0e8f5] bg-white/90 px-6 py-10 text-center shadow-[0_24px_70px_rgba(37,74,133,0.10)] backdrop-blur sm:px-14 sm:py-14">
        <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#d8e4ff] bg-[#f4f7ff] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#315db6]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6d92ed] opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#3064e8]" />
          </span>
          Coming soon
        </div>

        <p className="mt-5 text-sm font-semibold text-[#64748b]">A new GovCon360 workspace</p>
        <h1 className="mt-2 text-balance text-3xl font-bold tracking-[-0.035em] text-[#14243c] sm:text-[42px] sm:leading-[1.13]">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-[510px] text-pretty text-[15px] leading-7 text-[#627188] sm:text-base">
          {description || "We’re preparing this space for you. New tools and useful content will appear here as this section takes shape."}
        </p>

        <div className="mx-auto mt-8 flex max-w-[430px] items-center gap-3 rounded-2xl border border-[#e8edf5] bg-[#f9fbfe] px-4 py-3 text-left sm:px-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-[#3064e8] shadow-sm ring-1 ring-[#e7edf7]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]">
              <path d="M12 8v4l2.5 2.5M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <p className="text-xs font-semibold text-[#263a54]">This section is in progress</p>
            <p className="mt-0.5 text-xs leading-5 text-[#718198]">Please check back later for updates.</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/accounts" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#3064e8] px-5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(48,100,232,.22)] transition hover:bg-[#2556d1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3064e8]">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="m11.5 4-6 6 6 6M5.8 10H15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Back to Accounts
          </Link>
          <Link to="/customer-content" className="inline-flex h-11 items-center rounded-xl border border-[#d9e2ef] bg-white px-5 text-sm font-semibold text-[#31445f] transition hover:border-[#aebfe0] hover:bg-[#f8faff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3064e8]">
            Explore Customer Content
          </Link>
        </div>
      </div>
    </section>
  );
}
