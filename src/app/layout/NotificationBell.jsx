import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

export default function NotificationBell({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onMouseDown = (e) => {
      if (!ref.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative block cursor-pointer p-1"
      >
        <svg width="30" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        <span className="absolute -right-1 -top-2 flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-[#ffd60a] px-1 text-[12px] text-[#1f2937]">
          {notifications.length}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+18px)] z-50 w-[min(440px,calc(100vw-24px))] max-w-[calc(100vw-24px)] rounded-2xl bg-white text-[#111827] shadow-[0_0_10px_rgba(47,99,232,0.35)] sm:-right-[6px] sm:w-[440px]">
          {/* arrow pointing to the bell */}
          <span className="absolute -top-[7px] right-[17px] h-4 w-4 rotate-45 bg-white" />

          <h2 className="border-b border-gray-300 px-[21px] py-[17px] text-[21px] font-medium">
            Notifications
          </h2>

          <div className="max-h-[300px] overflow-y-auto px-[21px] py-[22px] text-[15px]">
            {notifications.length === 0 ? (
              <p>No new notifications</p>
            ) : (
              notifications.map((item) => (
                <p key={item.id} className="border-b border-gray-100 py-2 last:border-0">
                  {item.message}
                </p>
              ))
            )}
          </div>

          <div className="px-[21px] pb-[11px]">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="flex h-[44px] items-center justify-center gap-2 rounded-[10px] border-b border-[#ffd60a] bg-[#e1edfd] text-[17px] font-medium"
            >
              View All <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}