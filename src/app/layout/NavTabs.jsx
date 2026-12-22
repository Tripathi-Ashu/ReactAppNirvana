
import { useState } from "react";
import { NavLink, useLocation } from "react-router";

const tabs = [
  { to: "/accounts", label: "Accounts", icon: "⚙️" },
  { to: "/customer-content", label: "Customer Content" },
  { to: "/data-management", label: "Data Management" },
  { to: "/commerce", label: "Commerce" },
  { to: "/marketing-management", label: "Marketing Management", menu: true },
  { to: "/administration", label: "Administration", menu: "administration" },
];

const menuItems = [
  { to: "/marketing-accelerator", label: "Marketing Accelerator" },
  { to: "/small-business-data", label: "Small Business Data" },
  { to: "/resource-center", label: "Resource Center" },
  { to: "/blogs", label: "Blogs", secondary: true },
];

const administrationItems = [
  { to: "/administration/analytics", label: "Analytics" },
  {
    to: "/administration/virtual-assistant-manager",
    label: "Virtual Assistant Manager",
  },
  {
    to: "/administration/user-administration",
    label: "User Administration",
    submenu: true,
  },
  { to: "/administration/emails", label: "Emails" },
];

const userAdministrationItems = [
  { to: "/administration/affiliate-requests", label: "Affiliate Requests" },
  { to: "/administration/demo-requests", label: "Demo Requests" },
  {
    to: "/administration/collaboration-requests",
    label: "Collaboration Requests",
  },
  { to: "/administration/contact-requests", label: "Contact Request" },
  {
    to: "/administration/user-feedback-requests",
    label: "User Feedback Requests",
  },
];

const mobileNavSections = [
  {
    label: "Workspace",
    items: [
      ...tabs.filter((tab) => !tab.menu),
      { to: "/downloads", label: "Downloads" },
    ],
  },
  {
    label: "Marketing Management",
    items: [
      { to: "/marketing-management", label: "Overview" },
      ...menuItems,
    ],
  },
  {
    label: "Administration",
    items: [
      { to: "/administration", label: "Overview" },
      ...administrationItems,
      ...userAdministrationItems,
    ],
  },
];

const tabClass = ({ isActive }) =>
  `flex h-[46px] items-center gap-2 whitespace-nowrap rounded-t-[10px] border-2 border-b-0 px-[13px] text-[16px] font-semibold ${
    isActive
      ? "border-[#ffd60a] bg-white text-[#111827]"
      : "border-transparent text-white"
  } hover:border-transparent hover:bg-[#1d4ed8] hover:text-white`;

export default function NavTabs() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [administrationOpen, setAdministrationOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { pathname } = useLocation();

  const marketingActive = [
    "/marketing-management",
    ...menuItems.map((item) => item.to),
  ].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  const administrationActive = [
    "/administration",
    ...administrationItems.map((item) => item.to),
    ...userAdministrationItems.map((item) => item.to),
  ].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  return (
    <>
      <div className="relative flex items-center justify-between px-3 py-2 lg:hidden">
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-main-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/40 px-3 text-sm font-semibold text-white"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {mobileMenuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
          Menu
        </button>
        <div className="flex h-10 items-center gap-6 rounded-lg bg-[#e1edfd] px-4 text-[#1d4ed8]">
          <NavLink to="/downloads" aria-label="Downloads">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 3a10 10 0 1 0 8 0" />
              <path d="M12 6v11m-4-4 4 4 4-4" />
            </svg>
          </NavLink>
          <button type="button" aria-label="Help" className="cursor-pointer">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.500A9 9 0 1 1 21 12Z" />
              <path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.5M12 16.500h.01" />
            </svg>
          </button>
        </div>

        <nav
          id="mobile-main-navigation"
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape") setMobileMenuOpen(false);
          }}
          className={`${mobileMenuOpen ? "block" : "hidden"} absolute left-0 right-0 top-full z-[70] max-h-[calc(100dvh-120px)] overflow-y-auto border-t border-blue-200 bg-white px-4 py-3 text-slate-800 shadow-xl`}
        >
            {mobileNavSections.map((section) => (
              <section key={section.label} className="py-2">
                <h2 className="mb-1 px-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  {section.label}
                </h2>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {section.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `rounded-md px-3 py-2.5 text-sm font-medium ${
                          isActive
                            ? "bg-blue-50 text-blue-700"
                            : "text-slate-700 hover:bg-slate-50"
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </section>
            ))}
        </nav>
      </div>

    <div className="hidden items-end justify-between gap-4 pl-[26px] pr-[22px] lg:flex">
      <nav className="flex min-w-0 flex-wrap items-end" aria-label="Main navigation">

        {tabs.map((tab) =>
          tab.menu === "administration" ? (
            <div
              key={tab.to}
              className="relative"
              onMouseEnter={() => setAdministrationOpen(true)}
              onMouseLeave={() => setAdministrationOpen(false)}
            >
              <NavLink
                to={tab.to}
                onClick={(event) => {
                  event.preventDefault();
                  setAdministrationOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setAdministrationOpen(false);
                  }
                }}
                aria-haspopup="true"
                aria-expanded={administrationOpen}
                className={() =>
                  tabClass({ isActive: administrationActive })
                }
              >
                {tab.label}
              </NavLink>

              <div
                className={`${
                  administrationOpen ? "block" : "hidden"
                } absolute left-0 top-full z-50 w-[230px] overflow-visible rounded-b-lg rounded-tr-lg border border-slate-200 bg-white text-slate-800 shadow-lg`}
              >
                {administrationItems.map((item) =>
                  item.submenu ? (
                    <div
                      key={item.to}
                      className="group/administration relative"
                    >
                      <NavLink
                        to={item.to}
                        onClick={() => setAdministrationOpen(false)}
                        className="flex h-[43.33px] items-center justify-between border-b border-slate-200 px-4 py-3 text-[14px] font-semibold leading-[18px] text-slate-800 hover:bg-blue-50 hover:text-[#3064e8] group-focus-within/administration:bg-white group-focus-within/administration:text-[#3064e8]"
                      >
                        {item.label}

                        <svg
                          aria-hidden="true"
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14" />
                          <path d="m13 6 6 6-6 6" />
                        </svg>
                      </NavLink>

                      <div className="invisible absolute left-full top-0 z-[60] w-[280px] opacity-0 transition-opacity group-hover/administration:visible group-hover/administration:opacity-100 group-focus-within/administration:visible group-focus-within/administration:opacity-100">
                        {userAdministrationItems.map((subItem) => (
                          <NavLink
                            key={subItem.to}
                            to={subItem.to}
                            onClick={() => setAdministrationOpen(false)}
                            className="flex h-[43.33px] items-center border-b border-slate-200 bg-white px-4 py-3 text-[14px] font-semibold leading-[18px] text-slate-800 last:border-b-0 hover:bg-blue-50 hover:text-[#3064e8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3064e8]"
                          >
                            {subItem.label}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setAdministrationOpen(false)}
                      className="flex h-[43.33px] items-center border-b border-slate-200 px-4 py-3 text-[14px] font-semibold leading-[18px] last:border-b-0 hover:bg-blue-50 hover:text-blue-700"
                    >
                      {item.label}
                    </NavLink>
                  )
                )}
              </div>
            </div>
          ) : tab.menu ? (
            <div
              key={tab.to}
              className="group relative"
              onMouseEnter={() => setMenuOpen(true)}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <NavLink
                to={tab.to}
                onClick={(event) => {
                  event.preventDefault();
                  setMenuOpen(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setMenuOpen(false);
                }}
                aria-haspopup="true"
                aria-expanded={menuOpen}
                className={() =>
                  tabClass({ isActive: marketingActive || menuOpen })
                }
              >
                {tab.label}
              </NavLink>

              <div
                className={`${
                  menuOpen ? "block" : "hidden"
                } absolute left-0 top-full z-50 w-[min(230px,calc(100vw-24px))] overflow-visible rounded-b-lg rounded-tr-lg border border-slate-200 bg-white text-slate-800 shadow-lg`}
              >
                {menuItems
                  .filter((item) => !item.secondary)
                  .map((item) =>
                    item.to === "/resource-center" ? (
                      <div
                        key={item.to}
                        className="group/resource relative"
                      >
                        <NavLink
                          to={item.to}
                          onClick={() => setMenuOpen(false)}
                          className="flex h-[43.33px] items-center justify-between border-b border-slate-200 px-4 py-3 text-[14px] font-semibold leading-[18px] group-hover/resource:bg-white group-hover/resource:text-[#3064e8] group-focus-within/resource:bg-white group-focus-within/resource:text-[#3064e8]"
                        >
                          {item.label}

                          <svg
                            aria-hidden="true"
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M5 12h14" />
                            <path d="m13 6 6 6-6 6" />
                          </svg>
                        </NavLink>

                        <div className="invisible absolute left-full top-0 z-[60] w-[230px] opacity-0 transition-opacity group-hover/resource:visible group-hover/resource:opacity-100 group-focus-within/resource:visible group-focus-within/resource:opacity-100">
                          <div className="overflow-hidden rounded-r-lg border border-slate-200 bg-white shadow-lg">
                            <NavLink
                              to="/blogs"
                              onClick={() => setMenuOpen(false)}
                              className="flex h-[42px] items-center border-b border-slate-200 px-4 py-3 text-[14px] font-semibold leading-[16px] text-slate-800 hover:text-[#3064e8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3064e8]"
                            >
                              Blogs
                            </NavLink>
                            <NavLink
                              to="/web-content"
                              onClick={() => setMenuOpen(false)}
                              className="flex h-[42px] items-center px-4 py-3 text-[14px] font-semibold leading-[16px] text-slate-800 hover:text-[#3064e8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3064e8]"
                            >
                              Web Content
                            </NavLink>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={() => setMenuOpen(false)}
                        className="flex h-[43.33px] items-center border-b border-slate-200 px-4 py-3 text-[14px] font-semibold leading-[18px] last:border-b-0 hover:bg-blue-50 hover:text-blue-700"
                      >
                        {item.label}
                      </NavLink>
                    )
                  )}
              </div>
            </div>
          ) : (
            <NavLink key={tab.to} to={tab.to} className={tabClass}>
              {tab.icon && (
                <span className="text-[14px]">{tab.icon}</span>
              )}
              {tab.label}
            </NavLink>
          )
        )}
      </nav>

      {/* Downloads and Help */}
      <div className="flex h-[48px] w-[100px] shrink-0 items-center justify-around rounded-t-[10px] bg-[#e1edfd] px-1 text-[#1d4ed8]">

        <NavLink to="/downloads" aria-label="Downloads">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 3a10 10 0 1 0 8 0" />
            <path d="M12 6v11m-4-4 4 4 4-4" />
          </svg>
        </NavLink>

        <button
          type="button"
          aria-label="Help"
          className="cursor-pointer"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.500A9 9 0 1 1 21 12Z" />
            <path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.5M12 16.500h.01" />
          </svg>
        </button>

      </div>
    </div>
    </>
  );
}
