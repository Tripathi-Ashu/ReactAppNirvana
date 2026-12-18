import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "react-oidc-context";
import { endLiferaySession } from "../../auth/liferaySession";
import { clearLiferaySsoFlag } from "../../features/blogs/api/openLiferaySso";

function Icon({ children }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      {children}
    </svg>
  );
}

const rowClass =
  "flex h-[41px] w-full cursor-pointer items-center gap-[7px] text-left text-[15px] text-[#6b6f80] hover:text-[#2f63e8]";

export default function UserMenu({ name, onChangePassword, onLogout }) {
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const profile = auth.user?.profile;
  const displayName =
    profile?.name ||
    profile?.preferred_username ||
    name ||
    "User";

  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");

  const close = () => setOpen(false);

  const handleLogout = () => {
    close();
    onLogout?.();
    endLiferaySession();
    clearLiferaySsoFlag();
    auth.signoutRedirect();
  };

  useEffect(() => {
    const onMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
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
        aria-label="User menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#b3d1ea] text-[15px] font-semibold text-[#1f3a4d]"
      >
        {initials}
      </button>

      {open && (
        <div className="absolute -right-[5px] top-[calc(100%+15px)] z-50 w-[200px] rounded-2xl bg-white px-[15px] py-[10px] shadow-[0_0_10px_rgba(47,99,232,0.35)]">
          <span className="absolute -top-[6px] right-[19px] h-3 w-3 rotate-45 bg-white" />

          <div className="flex h-[43px] items-center gap-[6px] border-b border-[#b9d3fb] text-[18px] text-[#4b5563]">
            <Icon>
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="10" r="3" />
              <path d="M6.5 19a6 6 0 0 1 11 0" />
            </Icon>
            <span className="truncate">{displayName}</span>
          </div>

          <Link to="/profile" onClick={close} className={`${rowClass} border-b border-[#b9d3fb]`}>
            <Icon>
              <circle cx="12" cy="12" r="3" />
              <path d="M10 2h4l.5 3 2 1 2.800-1.200 2 3.500-2.300 1.900v2.600l2.300 1.900-2 3.500-2.800-1.200-2 1-.5 3h-4l-.5-3-2-1-2.800 1.200-2-3.500L5 12.800v-2.600L2.700 8.300l2-3.500L7.500 6l2-1Z" />
            </Icon>
            User Profile
          </Link>

          <button
            type="button"
            onClick={() => { close(); onChangePassword?.(); }}
            className={`${rowClass} border-b border-[#b9d3fb]`}
          >
            <Icon>
              <circle cx="7.500" cy="16.500" r="4.500" />
              <path d="m11 13 10-10m-4 4 3 3m-6 0 2 2" />
            </Icon>
            Change Password
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className={rowClass}
          >
            <Icon>
              <circle cx="12" cy="12" r="10" />
              <path d="M7 12h10m-4-4 4 4-4 4" />
            </Icon>
            Logout
          </button>
        </div>
      )}
    </div>
  );
}