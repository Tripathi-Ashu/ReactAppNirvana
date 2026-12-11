let blogs = [
  { id: "blog-1", title: "How to Prepare for a Federal Contract Opportunity", category: "Guides", author: "GovCon360 Team", status: "Published", updatedAt: "Dec 08, 2026", excerpt: "A practical checklist for getting your business ready to pursue a federal opportunity." },
  { id: "blog-2", title: "Understanding the Federal Acquisition Lifecycle", category: "Insights", author: "GovCon360 Team", status: "Draft", updatedAt: "Dec 06, 2026", excerpt: "Learn the key stages involved in a government acquisition." },
  { id: "blog-3", title: "Building Stronger Agency Relationships", category: "Best Practices", author: "Editorial Team", status: "Published", updatedAt: "Dec 02, 2026", excerpt: "Ideas for building a thoughtful, consistent agency engagement strategy." },
];

export async function listBlogRecords() { return blogs.map((blog) => ({ ...blog })); }
export async function getBlogRecord(id) { return blogs.find((blog) => blog.id === id) ?? null; }
export async function createBlogRecord(data) {
  const blog = { ...data, id: `blog-${Date.now()}`, updatedAt: new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(new Date()) };
  blogs = [blog, ...blogs];
  return { ...blog };
}
export async function updateBlogRecord(id, data) {
  const index = blogs.findIndex((blog) => blog.id === id);
  if (index < 0) throw new Error("Blog was not found.");
  blogs[index] = { ...blogs[index], ...data, updatedAt: new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(new Date()) };
  return { ...blogs[index] };
}
export async function deleteBlogRecord(id) { blogs = blogs.filter((blog) => blog.id !== id); }
