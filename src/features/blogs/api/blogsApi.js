import { createBlogRecord, deleteBlogRecord, getBlogRecord, listBlogRecords, updateBlogRecord } from "../mocks/handlers";

// Replace these mock-backed functions with HTTP requests when the Blogs API is ready.
export const listBlogs = () => listBlogRecords();
export const getBlog = (id) => getBlogRecord(id);
export const createBlog = (data) => createBlogRecord(data);
export const updateBlog = (id, data) => updateBlogRecord(id, data);
export const deleteBlog = (id) => deleteBlogRecord(id);
