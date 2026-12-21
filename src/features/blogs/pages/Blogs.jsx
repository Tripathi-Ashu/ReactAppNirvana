import { useCallback, useEffect, useState } from "react";
import { openLiferayWithSso } from "../api/openLiferaySso";
import { liferayObjectUrl } from "../../../shared/api/liferayApi";
import { liferayFetch } from "../../../auth/liferayAuth";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
const API_URL = `${liferayObjectUrl("blogs")}/`;

// Liferay page where authors create a blog (given by the Liferay team).
// Used only as a fallback for the Edit button.
const ADD_BLOG_URL = import.meta.env.VITE_BLOG_EDITOR_URL || "";

// Liferay edit URL for one entry. Use {id} as the placeholder, e.g.
// https://your-liferay/web/site/blog-editor?entryId={id}
// Falls back to the editor page above if not set.
const EDIT_BLOG_URL = import.meta.env.VITE_BLOG_EDIT_URL || "";

const TYPE_LABEL = "Govcon360Resources-Blogs";

// Table column -> API field used for server-side sorting.
// Type is constant and Status has no reliable sort, so they are not sortable.
const SORT_FIELDS = {
  title: "title",
  modified: "dateModified",
  author: "author",
};

const COLUMNS = [
  ["title", "Title"],
  ["type", "Type"],
  ["status", "Status"],
  ["modified", "Modified"],
  ["author", "Author"],
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const formatDate = (value) =>
  new Date(value).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

// Convert one API item into the row shape the table uses.
const mapBlog = (item) => ({
  id: String(item.id),
  title: item.title || item.heading || "(Untitled)",
  type: TYPE_LABEL,
  statusKey: (item.status?.label || "draft").toLowerCase(),
  status: (item.status?.label_i18n || item.status?.label || "Draft").toUpperCase(),
  modified: item.dateModified,
  author: item.author || "-",
});

// Page numbers to show: current page +/- 2.
const visiblePages = (current, total) => {
  const start = Math.max(1, current - 2);
  const end = Math.min(total, current + 2);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

const TABLE_CELL_CLASSES =
  "px-[10px] py-1 text-[#181d27] whitespace-nowrap text-sm leading-[17px]";
const STATUS_CLASSES = {
  approved: "border-[#5aca75] text-[#287d3c]",
  pending: "border-[#d8aa5c] text-[#a36a12]",
  draft: "border-[#aeb8c5] text-[#657080]",
};
const PAGINATION_BUTTON_CLASSES =
  "block h-[45.33px] px-[15px] py-[10px] border-0 rounded bg-transparent text-[#6b6c7e] text-base leading-6 cursor-pointer disabled:opacity-[.65] disabled:cursor-not-allowed";
const statusClass = (key) => STATUS_CLASSES[key] || STATUS_CLASSES.draft;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
export default function Blogs() {
  const [blogs, setBlogs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({
    key: "modified",
    direction: "desc",
  });
  const [reloadTick, setReloadTick] = useState(0);

  // Wait 300 ms after typing stops before calling the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch the current page from the API whenever a control changes.
  useEffect(() => {
    const controller = new AbortController();

    const params = new URLSearchParams({
      page: String(currentPage),
      pageSize: String(pageSize),
      sort: `${SORT_FIELDS[sortConfig.key]}:${sortConfig.direction}`,
    });
    if (debouncedSearch) params.set("search", debouncedSearch);

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError(null);
      }
    });

    liferayFetch(`${API_URL}?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((data) => {
        setBlogs((data.items || []).map(mapBlog));
        setTotalCount(data.totalCount ?? 0);
        setLastPage(Math.max(data.lastPage ?? 1, 1));
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [currentPage, pageSize, debouncedSearch, sortConfig, reloadTick]);

  // Reload when the author comes back from the Liferay tab so a newly
  // published or edited blog shows up without a manual refresh.
  const reload = useCallback(() => setReloadTick((tick) => tick + 1), []);
  useEffect(() => {
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  const totalPages = lastPage;
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const firstEntry = totalCount ? startIndex + 1 : 0;
  const lastEntry = Math.min(startIndex + blogs.length, totalCount);

  const handleSort = (key) => {
    setSortConfig((previous) => ({
      key,
      direction:
        previous.key === key && previous.direction === "asc" ? "desc" : "asc",
    }));
    setCurrentPage(1);
  };

  const goToPage = (page) =>
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));

  const openEditBlog = (blog) => {
    const url = EDIT_BLOG_URL
      ? EDIT_BLOG_URL.replace("{id}", encodeURIComponent(blog.id))
      : ADD_BLOG_URL;
    if (!url) {
      window.alert("Blog edit URL is not configured (VITE_BLOG_EDIT_URL).");
      return;
    }
    window.open(url, "_blank", "noopener");
  };

  const sortIcon = (key) => {
    const active = sortConfig.key === key;
    return (
      <span
        className={`flex-none text-base leading-4 ${
          active ? "text-[#3064e8]" : "text-[#b9ccec]"
        }`}
      >
        {active ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}
      </span>
    );
  };

  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[1250px] bg-white pb-10 text-[#181d27]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h2 className="m-0 text-xl font-bold leading-[26px] text-[#181d27]">
          GovCon360 Blogs
        </h2>
        <button
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-x-0 border-t-0 border-b-2 border-b-[#f2c600] bg-[#3064e8] px-5 py-3 text-base font-semibold leading-6 text-white hover:bg-[#2555cc]"
          type="button"
          onClick={() => openLiferayWithSso("blogs")}
        >
          <span className="text-xl leading-5 font-normal">+</span> Add New Blog
        </button>
      </div>

      <div className="mb-[10px] flex items-center justify-between gap-4 max-[640px]:flex-col max-[640px]:items-stretch">
        <div className="flex items-center text-base text-[#59636f] max-[640px]:self-start">
          <span>Show</span>
          <select
            className="mx-[10px] h-[26px] w-16 cursor-pointer rounded border border-[#d1d5db] bg-[#dbeafe] px-2 py-1 text-base text-[#1e40af]"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setCurrentPage(1);
            }}
            aria-label="Entries per page"
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </select>
          <span>Entries</span>
        </div>

        <input
          type="search"
          className="ml-2 h-[34px] w-[248px] max-w-full rounded-lg border border-[#d1d5db] bg-white px-[14px] py-[6px] text-base text-[#111827] outline-none placeholder:text-[#9ca3af] focus:border-[#3064e8] focus:shadow-[0_0_0_2px_rgba(48,100,232,0.12)] max-[640px]:w-full"
          placeholder="Search articles..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search articles"
        />
      </div>

      {error && (
        <div
          className="mb-[10px] flex items-center justify-between gap-3 rounded-lg border border-[#f1b5b5] bg-[#fdf2f2] px-[14px] py-[10px] text-sm text-[#9b1c1c]"
          role="alert"
        >
          <span>Could not load blogs: {error}</span>
          <button
            className="cursor-pointer rounded-md border border-[#9b1c1c] bg-white px-3 py-1 text-[13px] font-semibold text-[#9b1c1c]"
            type="button"
            onClick={reload}
          >
            Try again
          </button>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="m-0 w-full min-w-[900px] table-auto border-collapse">
          <thead className="bg-[#e0eeff]">
            <tr>
              {COLUMNS.map(([key, label]) => {
                const sortable = Boolean(SORT_FIELDS[key]);
                return (
                  <th
                    key={key}
                    className="border-b border-[#d4e2f4] py-2 pl-[10px] pr-[26px] text-left text-sm font-bold leading-[18px] whitespace-nowrap text-[#181d27]"
                    aria-sort={
                      sortable && sortConfig.key === key
                        ? sortConfig.direction === "asc" ? "ascending" : "descending"
                        : "none"
                    }
                  >
                    {sortable ? (
                      <button
                        className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent p-0 text-left font-[inherit] text-inherit hover:text-[#3064e8] focus-visible:text-[#3064e8] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[#3064e8]"
                        type="button"
                        onClick={() => handleSort(key)}
                        aria-label={`Sort by ${label}${
                          sortConfig.key === key
                            ? `, ${sortConfig.direction === "asc" ? "ascending" : "descending"}`
                            : ""
                        }`}
                      >
                        {label} {sortIcon(key)}
                      </button>
                    ) : (
                      <span className="block">{label}</span>
                    )}
                  </th>
                );
              })}
              <th className="cursor-default border-b border-[#d4e2f4] py-2 pl-[10px] pr-[26px] text-left text-sm font-bold leading-[18px] whitespace-nowrap text-[#181d27]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody
            className={
              loading && blogs.length
                ? "opacity-[.55] transition-opacity duration-150"
                : ""
            }
          >
            {loading && !blogs.length ? (
              <tr>
                <td
                  colSpan="6"
                  className="px-5 py-12 text-center text-sm leading-[17px] whitespace-nowrap text-[#777]"
                >
                  Loading blogs...
                </td>
              </tr>
            ) : blogs.length ? (
              blogs.map((blog) => (
                <tr
                  key={blog.id}
                  className="odd:bg-[#f7f8f9] even:bg-white hover:bg-[#deeaff]"
                >
                  <td className={`${TABLE_CELL_CLASSES} max-w-[360px]`}>
                    <span className="block max-w-[360px] overflow-hidden text-ellipsis font-semibold leading-[17px] text-[#181d27]">
                      {blog.title}
                    </span>
                    <small className="mt-0 block text-xs leading-[17px] text-[#a1a7b3]">
                      {blog.id}
                    </small>
                  </td>
                  <td className={TABLE_CELL_CLASSES}>
                    {blog.type}
                  </td>
                  <td className={TABLE_CELL_CLASSES}>
                    <span
                      className={`my-[2px] mr-1 inline-block rounded-[2px] border bg-white px-1 py-[2px] text-[10px] font-semibold leading-[10px] ${
                        statusClass(blog.statusKey)
                      }`}
                    >
                      {blog.status}
                    </span>
                  </td>
                  <td className={TABLE_CELL_CLASSES}>
                    {formatDate(blog.modified)}
                  </td>
                  <td className={TABLE_CELL_CLASSES}>
                    {blog.author}
                  </td>
                  <td className={`${TABLE_CELL_CLASSES} text-center`}>
                    <button
                      className="inline-flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-[#181d27] hover:text-[#3064e8]"
                      title="Edit Blog"
                      aria-label={`Edit ${blog.title}`}
                      onClick={() => openEditBlog(blog)}
                    >
                      <svg className="h-6 w-[22px]" viewBox="0 0 24 24"
                        fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.375 2.625a1 1 0 0 1 3 3L12 15l-4 1 1-4Z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="6"
                  className="px-5 py-12 text-center text-sm leading-[17px] whitespace-nowrap text-[#777]"
                >
                  {error ? "Blogs could not be loaded." : "No blog articles found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-[6px] flex flex-wrap items-center justify-between gap-4 max-[640px]:flex-col max-[640px]:items-start">
        <div className="pt-3 text-sm leading-4 text-[#475467]">
          Showing {firstEntry} to {lastEntry} of {totalCount} entries
        </div>
        <ul className="m-0 flex list-none items-center p-0 max-[640px]:w-full max-[640px]:flex-wrap">
          <li className="mx-1 rounded bg-[#dbdbdb] px-[10px] py-0 max-[640px]:first:flex-1">
            <button
              className={`${PAGINATION_BUTTON_CLASSES} enabled:hover:bg-[#c9d8f3] enabled:hover:text-[#214fc9] max-[640px]:w-full`}
              disabled={safePage === 1}
              onClick={() => goToPage(safePage - 1)}
            >
              Previous
            </button>
          </li>
          {visiblePages(safePage, totalPages).map((page) => (
            <li
              key={page}
              className={`mx-1 rounded px-[10px] py-0 ${
                safePage === page ? "bg-transparent" : "bg-[#dbdbdb]"
              }`}
            >
              <button
                className={`${PAGINATION_BUTTON_CLASSES} ${
                  safePage === page
                    ? "border-b-[3px] border-b-[#f0c500] bg-[#3064e8] font-semibold text-white"
                    : "enabled:hover:bg-[#c9d8f3] enabled:hover:text-[#214fc9]"
                }`}
                aria-current={safePage === page ? "page" : undefined}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            </li>
          ))}
          <li className="mx-1 rounded bg-[#dbdbdb] px-[10px] py-0 max-[640px]:last:flex-1">
            <button
              className={`${PAGINATION_BUTTON_CLASSES} enabled:hover:bg-[#c9d8f3] enabled:hover:text-[#214fc9] max-[640px]:w-full`}
              disabled={safePage >= totalPages}
              onClick={() => goToPage(safePage + 1)}
            >
              Next
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}