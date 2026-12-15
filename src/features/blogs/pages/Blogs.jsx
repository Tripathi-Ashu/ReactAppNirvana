import { useCallback, useEffect, useState } from "react";
import { openLiferayWithSso } from "../api/openLiferaySso";

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
// TESTING SETUP: the browser calls Liferay directly using basic auth taken
// from .env. These values end up in the built JS, so use a read-only test
// account and do not ship this to production.
const API_URL = import.meta.env.VITE_BLOGS_API || "";
const LIFERAY_USER = import.meta.env.VITE_LIFERAY_USER || "";
const LIFERAY_PASS = import.meta.env.VITE_LIFERAY_PASS || "";

const AUTH_HEADERS = LIFERAY_USER
  ? { Authorization: "Basic " + btoa(`${LIFERAY_USER}:${LIFERAY_PASS}`) }
  : {};

// Liferay page where authors create a blog (given by the Liferay team).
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

const statusClass = (key) =>
  key === "approved" ? "approved" : key === "pending" ? "pending" : "draft";

// Page numbers to show: current page +/- 2.
const visiblePages = (current, total) => {
  const start = Math.max(1, current - 2);
  const end = Math.min(total, current + 2);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

const styles = `
.blog-app, .blog-app * {
  box-sizing: border-box;
  font-family: "Inter", sans-serif;
}
.blog-app {
  max-width: 1250px;
  width: calc(100% - 32px);
  margin: 0 auto;
  padding: 0 0 40px;
  background: #fff;
  color: #181d27;
}
.blog-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 16px;
}
.blog-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  line-height: 26px;
  color: #181d27;
}
.add-blog-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 0;
  border-radius: 8px;
  border-bottom: 2px solid #f2c600;
  background: #3064e8;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
  cursor: pointer;
}
.add-blog-btn:hover { background: #2555cc; }
.plus-icon { font-size: 20px; line-height: 20px; font-weight: 400; }
.blog-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin: 0 0 10px;
}
.entries-control {
  display: flex;
  align-items: center;
  gap: 0;
  color: #59636f;
  font-size: 16px;
}
.entries-control select {
  width: 64px;
  height: 26px;
  margin: 0 10px;
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: #dbeafe;
  color: #1e40af;
  font-size: 16px;
  cursor: pointer;
}
.blog-search {
  width: 248px;
  max-width: 100%;
  height: 34px;
  margin-left: 8px;
  padding: 6px 14px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  outline: none;
  background: #fff;
  color: #111827;
  font-size: 16px;
}
.blog-search:focus {
  border-color: #3064e8;
  box-shadow: 0 0 0 2px rgba(48,100,232,.12);
}
.blog-search::placeholder { color: #9ca3af; }
.blog-table-wrapper { width: 100%; overflow-x: auto; }
.blog-table {
  width: 100%;
  min-width: 900px;
  margin: 0;
  border-collapse: collapse;
  table-layout: auto;
}
.blog-table thead { background: #e0eeff; }
.blog-table th {
  padding: 8px 26px 8px 10px;
  border-bottom: 1px solid #d4e2f4;
  color: #181d27;
  text-align: left;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
}
.sort-button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.sort-button:hover, .sort-button:focus-visible { color: #3064e8; }
.sort-button:focus-visible { outline: 2px solid #3064e8; outline-offset: 3px; }
.plain-heading { display: block; }
.blog-table th.actions-heading { cursor: default; }
.sort-icon {
  flex: 0 0 auto;
  color: #b9ccec;
  font-size: 16px;
  line-height: 16px;
}
.sort-icon.active { color: #3064e8; }
.blog-table td {
  padding: 4px 10px;
  color: #181d27;
  white-space: nowrap;
  font-size: 14px;
  line-height: 17px;
}
.blog-table tbody tr:nth-child(odd) { background: #f7f8f9; }
.blog-table tbody tr:nth-child(even) { background: #fff; }
.blog-table tbody tr:hover { background: #deeaff; }
.blog-table tbody.is-loading { opacity: .55; transition: opacity .15s; }
.blog-title-cell { max-width: 360px; }
.blog-title-cell span {
  display: block;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #181d27;
  font-weight: 600;
  line-height: 17px;
}
.blog-title-cell small {
  display: block;
  margin-top: 0;
  color: #a1a7b3;
  font-size: 12px;
  line-height: 17px;
}
.status-badge {
  display: inline-block;
  margin: 2px 4px 2px 0;
  padding: 2px 4px;
  border: 1px solid;
  border-radius: 2px;
  font-size: 10px;
  font-weight: 600;
  line-height: 10px;
}
.status-badge.approved { border-color: #5aca75; background: #fff; color: #287d3c; }
.status-badge.pending { border-color: #d8aa5c; background: #fff; color: #a36a12; }
.status-badge.draft { border-color: #aeb8c5; background: #fff; color: #657080; }
.actions-cell { text-align: center; }
.edit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: #181d27;
  cursor: pointer;
}
.edit-btn:hover { color: #3064e8; }
.no-data { padding: 48px 20px !important; color: #777; text-align: center; }
.error-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  padding: 10px 14px;
  border: 1px solid #f1b5b5;
  border-radius: 8px;
  background: #fdf2f2;
  color: #9b1c1c;
  font-size: 14px;
}
.error-box button {
  padding: 4px 12px;
  border: 1px solid #9b1c1c;
  border-radius: 6px;
  background: #fff;
  color: #9b1c1c;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.blog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 6px;
}
.entries-info { padding-top: 12px; color: #475467; font-size: 14px; line-height: 16px; }
.pagination {
  display: flex;
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;
}
.pagination li {
  margin: 0 4px;
  padding: 0 10px;
  border-radius: 4px;
  background: #dbdbdb;
}
.pagination li.current-page-item { background: transparent; }
.pagination button {
  display: block;
  height: 45.33px;
  padding: 10px 15px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: #6b6c7e;
  font-size: 16px;
  line-height: 24px;
  cursor: pointer;
}
.pagination button.current-page {
  border-bottom: 3px solid #f0c500;
  border-color: #3064e8;
  border-bottom-color: #f0c500;
  background: #3064e8;
  color: #fff;
  font-weight: 600;
}
.pagination button:disabled { opacity: .65; cursor: not-allowed; }
.pagination button:not(:disabled):hover:not(.current-page) {
  background: #c9d8f3;
  color: #214fc9;
}
@media (max-width: 640px) {
  .blog-toolbar { align-items: stretch; flex-direction: column; }
  .entries-control { align-self: flex-start; }
  .blog-search { width: 100%; }
  .blog-footer { align-items: flex-start; flex-direction: column; }
  .pagination { width: 100%; flex-wrap: wrap; }
  .pagination li:first-child, .pagination li:last-child { flex: 1; }
  .pagination li button { width: 100%; }
}
`;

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

    setLoading(true);
    setError(null);

    fetch(`${API_URL}?${params.toString()}`, {
      signal: controller.signal,
      headers: AUTH_HEADERS,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Request failed (${res.status})`);
        return res.json();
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

  const openAddBlog = () => {
    if (!ADD_BLOG_URL) {
      window.alert("Blog editor URL is not configured (VITE_BLOG_EDITOR_URL).");
      return;
    }
    window.open(ADD_BLOG_URL, "_blank", "noopener");
  };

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
      <span className={`sort-icon ${active ? "active" : ""}`}>
        {active ? (sortConfig.direction === "asc" ? "↑" : "↓") : "↕"}
      </span>
    );
  };

  return (
    <div className="blog-app">
      <style>{styles}</style>

      <div className="blog-header">
        <h2>GovCon360 Blogs</h2>
        <button className="add-blog-btn" type="button" onClick={() => openLiferayWithSso("blogs")}>
          <span className="plus-icon">+</span> Add New Blog
        </button>
      </div>

      <div className="blog-toolbar">
        <div className="entries-control">
          <span>Show</span>
          <select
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
          className="blog-search"
          placeholder="Search articles..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search articles"
        />
      </div>

      {error && (
        <div className="error-box" role="alert">
          <span>Could not load blogs: {error}</span>
          <button type="button" onClick={reload}>Try again</button>
        </div>
      )}

      <div className="blog-table-wrapper">
        <table className="blog-table">
          <thead>
            <tr>
              {COLUMNS.map(([key, label]) => {
                const sortable = Boolean(SORT_FIELDS[key]);
                return (
                  <th
                    key={key}
                    aria-sort={
                      sortable && sortConfig.key === key
                        ? sortConfig.direction === "asc" ? "ascending" : "descending"
                        : "none"
                    }
                  >
                    {sortable ? (
                      <button
                        className="sort-button"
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
                      <span className="plain-heading">{label}</span>
                    )}
                  </th>
                );
              })}
              <th className="actions-heading">Actions</th>
            </tr>
          </thead>
          <tbody className={loading && blogs.length ? "is-loading" : ""}>
            {loading && !blogs.length ? (
              <tr><td colSpan="6" className="no-data">Loading blogs...</td></tr>
            ) : blogs.length ? (
              blogs.map((blog) => (
                <tr key={blog.id}>
                  <td className="blog-title-cell">
                    <span>{blog.title}</span>
                    <small>{blog.id}</small>
                  </td>
                  <td>{blog.type}</td>
                  <td>
                    <span className={`status-badge ${statusClass(blog.statusKey)}`}>
                      {blog.status}
                    </span>
                  </td>
                  <td>{formatDate(blog.modified)}</td>
                  <td>{blog.author}</td>
                  <td className="actions-cell">
                    <button
                      className="edit-btn"
                      title="Edit Blog"
                      aria-label={`Edit ${blog.title}`}
                      onClick={() => openEditBlog(blog)}
                    >
                      <svg width="22" height="24" viewBox="0 0 24 24"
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
                <td colSpan="6" className="no-data">
                  {error ? "Blogs could not be loaded." : "No blog articles found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="blog-footer">
        <div className="entries-info">
          Showing {firstEntry} to {lastEntry} of {totalCount} entries
        </div>
        <ul className="pagination">
          <li>
            <button disabled={safePage === 1} onClick={() => goToPage(safePage - 1)}>
              Previous
            </button>
          </li>
          {visiblePages(safePage, totalPages).map((page) => (
            <li key={page} className={safePage === page ? "current-page-item" : ""}>
              <button
                className={safePage === page ? "current-page" : ""}
                aria-current={safePage === page ? "page" : undefined}
                onClick={() => goToPage(page)}
              >
                {page}
              </button>
            </li>
          ))}
          <li>
            <button disabled={safePage >= totalPages} onClick={() => goToPage(safePage + 1)}>
              Next
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}