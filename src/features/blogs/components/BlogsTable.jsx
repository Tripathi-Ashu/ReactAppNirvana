import { Link } from "react-router";

export default function BlogsTable({ blogs, onDelete }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm">
    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Blog</th><th className="px-5 py-3 font-semibold">Category</th><th className="px-5 py-3 font-semibold">Author</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Updated</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead>
    <tbody className="divide-y divide-slate-100">{blogs.map((blog) => <tr key={blog.id}>
      <td className="max-w-sm px-5 py-4"><p className="truncate font-semibold text-slate-800">{blog.title}</p><p className="mt-1 truncate text-xs text-slate-500">{blog.excerpt}</p></td>
      <td className="px-5 py-4 text-slate-600">{blog.category}</td><td className="px-5 py-4 text-slate-600">{blog.author}</td>
      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${blog.status === "Published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{blog.status}</span></td>
      <td className="whitespace-nowrap px-5 py-4 text-slate-600">{blog.updatedAt}</td>
      <td className="px-5 py-4"><div className="flex justify-end gap-1"><Link to={`/blogs/${blog.id}/edit`} className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">Edit</Link><button type="button" onClick={() => onDelete(blog)} className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100">Delete</button></div></td>
    </tr>)}{!blogs.length && <tr><td colSpan="6" className="px-5 py-12 text-center text-slate-500">No blogs found.</td></tr>}</tbody>
  </table></div>;
}
