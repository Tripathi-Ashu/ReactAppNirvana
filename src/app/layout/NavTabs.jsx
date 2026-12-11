import { useState } from "react";
import { NavLink } from "react-router";

const tabs = [
  { to: "/accounts", label: "Accounts", icon: "⚙️" },
  { to: "/customer-content", label: "Customer Content" },
  { to: "/data-management", label: "Data Management" },
  { to: "/commerce", label: "Commerce" },
  { to: "/marketing-management", label: "Marketing Management", menu: true },
  { to: "/administration", label: "Administration" },
];

const menuItems = [
  { to: "/marketing-accelerator", label: "Marketing Accelerator" },
  { to: "/small-business-data", label: "Small Business Data" },
  { to: "/resource-center", label: "Resource Center" },
  { to: "/blogs", label: "Blogs", secondary: true },
];

const tabClass = ({ isActive }) =>
  `flex h-[46px] items-center gap-2 whitespace-nowrap rounded-t-[10px] border-2 border-b-0 px-[13px] text-[16px] font-semibold ${
    isActive
      ? "border-[#ffd60a] bg-white text-[#111827]"
      : "border-transparent text-white hover:bg-white/10"
  }`;

export default function NavTabs() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex items-end justify-between gap-4 pl-[26px] pr-[22px]">
      <nav className="flex flex-wrap items-end" aria-label="Main navigation">
        {tabs.map((tab) => tab.menu ? (
          <div key={tab.to} className="group relative">
            <NavLink
              to={tab.to}
              onClick={(event) => { event.preventDefault(); setMenuOpen((open) => !open); }}
              onKeyDown={(event) => { if (event.key === "Escape") setMenuOpen(false); }}
              aria-haspopup="true"
              aria-expanded={menuOpen}
              className={tabClass}
            >
              {tab.label}
            </NavLink>
            <div className={`${menuOpen ? "block" : "hidden"} absolute left-0 top-full z-50 grid w-[min(520px,calc(100vw-24px))] grid-cols-2 overflow-hidden rounded-b-lg rounded-tr-lg border border-slate-200 bg-white text-slate-800 shadow-lg`}>
              <div className="col-start-1 flex flex-col">
                {menuItems.filter((item) => !item.secondary).map((item) => (
                  <NavLink key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className="flex min-h-[52px] items-center border-b border-slate-200 px-5 text-[15px] font-medium hover:bg-blue-50 hover:text-blue-700 last:border-b-0">{item.label}</NavLink>
                ))}
              </div>
              <NavLink to="/blogs" onClick={() => setMenuOpen(false)} className="row-start-3 flex min-h-[52px] items-center border-l border-slate-200 px-5 text-[15px] font-medium hover:bg-blue-50 hover:text-blue-700">Blogs</NavLink>
            </div>
          </div>
        ) : (
          <NavLink key={tab.to} to={tab.to} className={tabClass}>
            {tab.icon && <span className="text-[14px]">{tab.icon}</span>}
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex h-[48px] w-[100px] shrink-0 items-center justify-around rounded-t-[10px] bg-[#e1edfd] px-1 text-[#1d4ed8]">
        <NavLink to="/downloads" aria-label="Downloads">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3a10 10 0 1 0 8 0" />
            <path d="M12 6v11m-4-4 4 4 4-4" />
          </svg>
        </NavLink>
        <button type="button" aria-label="Help" className="cursor-pointer">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.500A9 9 0 1 1 21 12Z" />
            <path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.5M12 16.500h.01" />
          </svg>
        </button>
      </div>
    </div>
  );
}
