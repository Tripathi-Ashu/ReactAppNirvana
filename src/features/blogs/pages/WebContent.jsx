import { useEffect, useRef, useState } from "react";
 
import { openLiferayWithSso } from "../api/openLiferaySso";

import { createWebContent, fetchWebContent } from "../api/webContentApi";
 
const inputClass =

  "w-full rounded-lg border border-[#d1d5db] bg-white px-3.5 py-2.5 text-sm text-[#181d27] outline-none transition placeholder:text-[#98a2b3] focus:border-[#3064e8] focus:ring-2 focus:ring-[#3064e8]/15";
 
const errorClass = "mt-1.5 text-xs font-medium text-red-600";
 
function CloseIcon() {

  return (
<svg

      aria-hidden="true"

      viewBox="0 0 24 24"

      className="h-5 w-5"

      fill="none"

      stroke="currentColor"

      strokeWidth="2"

      strokeLinecap="round"
>
<path d="m18 6-12 12M6 6l12 12" />
</svg>

  );

}
 
function UploadIcon() {

  return (
<svg

      aria-hidden="true"

      viewBox="0 0 24 24"

      className="h-6 w-6"

      fill="none"

      stroke="currentColor"

      strokeWidth="1.8"

      strokeLinecap="round"

      strokeLinejoin="round"
>
<path d="M12 16V4m0 0L7 9m5-5 5 5" />
<path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
</svg>

  );

}
 
// Handles missing images independently for every article.

function ArticleImage({ image, title }) {

  const [imageFailed, setImageFailed] = useState(false);
 
  if (!image?.url || imageFailed) {

    return (
<div className="flex h-40 w-full items-center justify-center bg-[#f2f4f7] text-sm text-[#98a2b3]">

        No image available
</div>

    );

  }
 
  return (
<img

      src={image.url}

      alt={image.alt || title || "Web content image"}

      onError={() => setImageFailed(true)}

      className="h-auto max-h-40 w-full object-contain"

      loading="lazy"

    />

  );

}
 
export default function WebContent() {

  const fileInputRef = useRef(null);
 
  const [title, setTitle] = useState("");

  const [date, setDate] = useState("");

  const [image, setImage] = useState(null);

  const [previewUrl, setPreviewUrl] = useState("");

  const [content, setContent] = useState("");
 
  const [errors, setErrors] = useState({});

  const [isDragging, setIsDragging] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const [showForm, setShowForm] = useState(false);
 
  const [articles, setArticles] = useState([]);

  const [listLoading, setListLoading] = useState(true);

  const [listError, setListError] = useState("");
 
  const [publishing, setPublishing] = useState(false);

  const [submitError, setSubmitError] = useState("");
 
  const loadArticles = async () => {

    setListLoading(true);

    setListError("");
 
    try {

      const result = await fetchWebContent({

        page: 1,

        pageSize: 100,

      });
 
      setArticles(result.items ?? []);

    } catch (error) {

      setListError(

        error.message || "Could not load web content from Liferay."

      );

    } finally {

      setListLoading(false);

    }

  };
 
  useEffect(() => {

    Promise.resolve().then(loadArticles);

  }, []);
 
  useEffect(() => {

    if (!previewUrl) return undefined;
 
    return () => URL.revokeObjectURL(previewUrl);

  }, [previewUrl]);
 
  useEffect(() => {

    const onKeyDown = (event) => {

      if (event.key === "Escape" && showForm) {

        setShowForm(false);

      }

    };
 
    document.addEventListener("keydown", onKeyDown);
 
    return () => document.removeEventListener("keydown", onKeyDown);

  }, [showForm]);
 
  const resetForm = () => {
    setTitle("");
    setDate("");
    setImage(null);
    setPreviewUrl("");
    setContent("");
    setErrors({});
    setSubmitted(false);
    setSubmitError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const close = () => {
    setShowForm(false);
    resetForm();
  };

  const openForm = () => {
    resetForm();
    setShowForm(true);
  };
 
  const processImage = (file) => {

    if (!file) return;
 
    if (!file.type.startsWith("image/")) {

      setErrors((current) => ({

        ...current,

        image: "Choose a PNG, JPG, WEBP, or GIF image.",

      }));

      return;

    }
 
    if (file.size > 5 * 1024 * 1024) {

      setErrors((current) => ({

        ...current,

        image: "Image size must be less than 5 MB.",

      }));

      return;

    }
 
    setImage(file);

    setPreviewUrl(URL.createObjectURL(file));
 
    setErrors((current) => ({

      ...current,

      image: "",

    }));

  };
 
  const submit = async (event) => {

    event.preventDefault();
 
    const nextErrors = {};
 
    if (!title.trim()) {

      nextErrors.title = "Title is required.";

    }
 
    if (!date) {

      nextErrors.date = "Date is required.";

    }
 
    if (!content.trim()) {

      nextErrors.content = "Content cannot be empty.";

    }
 
    setErrors(nextErrors);
 
    if (Object.keys(nextErrors).length) return;
 
    setPublishing(true);

    setSubmitError("");
 
    try {

      await createWebContent({

        title: title.trim(),

        date,

        image,

        content: content.trim(),

      });
 
      await loadArticles();

      setSubmitted(true);

    } catch (error) {

      setSubmitError(

        error.message || "Could not publish this content to Liferay."

      );

    } finally {

      setPublishing(false);

    }

  };
 
  if (!showForm) {

    return (
<div className="mx-auto w-[calc(100%-32px)] max-w-[1250px] py-6 text-[#181d27] sm:py-8">
<div className="flex flex-col gap-5 border-b border-[#e4e7ec] pb-5 sm:flex-row sm:items-center sm:justify-between">
<div>
<p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#3064e8]">

              Resource Center
</p>
 
            <h1 className="mt-1 text-2xl font-bold">Web Content</h1>
 
            <p className="mt-1 text-sm text-[#667085]">

              Choose where you want to create your content.
</p>
</div>
 
          <div className="flex flex-wrap gap-3 sm:justify-end">
<button

              type="button"

              onClick={openForm}

              className="rounded-lg border-b-2 border-b-[#f2c600] bg-[#3064e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2555cc]"
>

              Add Content from React
</button>
 
            <button

              type="button"

              onClick={() => openLiferayWithSso("webContentNew")}

              className="rounded-lg border border-[#3064e8] bg-white px-4 py-2.5 text-sm font-semibold text-[#3064e8] hover:bg-[#f4f7ff]"
>

              Add Content from Liferay
</button>
</div>
</div>
 
        <section className="mt-6" aria-labelledby="web-content-list-title">
<div className="mb-3 flex items-center justify-between gap-3">
<h2 id="web-content-list-title" className="text-lg font-bold">

              Published Web Content
</h2>
 
            <button

              type="button"

              onClick={loadArticles}

              disabled={listLoading}

              className="rounded-md border border-[#d0d5dd] px-3 py-2 text-sm font-semibold text-[#344054] hover:bg-[#f9fafb] disabled:opacity-60"
>

              {listLoading ? "Refreshing…" : "Refresh"}
</button>
</div>
 
          {listError && (
<div

              role="alert"

              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
>

              {listError}
</div>

          )}
 
          {listLoading && !articles.length && (
<p className="py-8 text-center text-sm text-[#667085]">

              Loading content from Liferay…
</p>

          )}
 
          {!listLoading && !listError && !articles.length && (
<p className="rounded-lg border border-[#e4e7ec] px-4 py-8 text-center text-sm text-[#667085]">

              No web content found.
</p>

          )}
 
          {articles.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {articles.map((article) => (
<article

                  key={article.id}

                  className="overflow-hidden rounded-lg border border-[#e4e7ec] bg-white shadow-sm"
>
<ArticleImage

                    image={article.image}

                    title={article.title}

                  />
 
                  <div className="p-4">
<h3 className="line-clamp-2 font-semibold text-[#181d27]">

                      {article.title || "Untitled content"}
</h3>
 
                    <p className="mt-2 text-xs text-[#667085]">

                      {article.author || "Liferay"}

                      {article.modifiedAt

                        ? ` · ${new Date(

                            article.modifiedAt

                          ).toLocaleDateString()}`

                        : ""}
</p>
 
                    {article.description && (
<p className="mt-3 line-clamp-3 text-sm text-[#475467]">

                        {article.description

                          .replace(/<[^>]*>/g, " ")

                          .trim()}
</p>

                    )}
</div>
</article>

              ))}
</div>

          )}
</section>
</div>

    );

  }
 
  return (
<div

      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101828]/55 p-3 sm:p-6"

      onMouseDown={(event) => {

        if (event.target === event.currentTarget) close();

      }}
>
<section

        role="dialog"

        aria-modal="true"

        aria-labelledby="web-content-title"

        className="flex max-h-[calc(100vh-24px)] w-full max-w-[760px] flex-col overflow-hidden rounded-xl border border-[#dfe3eb] bg-white shadow-2xl sm:max-h-[calc(100vh-48px)]"
>
<header className="flex shrink-0 items-start justify-between border-b border-[#e4e7ec] px-5 py-4 sm:px-7">
<div>
<p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#3064e8]">

              Resource Center
</p>
 
            <h1

              id="web-content-title"

              className="mt-1 text-xl font-bold text-[#181d27] sm:text-2xl"
>

              Create Web Content
</h1>
 
            <p className="mt-1 text-sm text-[#667085]">

              Add a new post with a title, date, cover image, and content.
</p>
</div>
 
          <button

            type="button"

            onClick={close}

            aria-label="Close form"

            className="rounded-md p-2 text-[#667085] hover:bg-[#f2f4f7] hover:text-[#181d27]"
>
<CloseIcon />
</button>
</header>
 
        {submitted ? (
<div className="overflow-y-auto px-5 py-12 text-center sm:px-7">
<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">

              ✓
</div>
 
            <h2 className="mt-4 text-lg font-semibold text-[#181d27]">

              Content is ready
</h2>
 
            <p className="mt-1 text-sm text-[#667085]">

              Your content has been saved to Liferay and added to the React

              content list.
</p>
 
            <button

              type="button"

              onClick={close}

              className="mt-6 rounded-lg border-b-2 border-b-[#f2c600] bg-[#3064e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2555cc]"
>

              Close
</button>
</div>

        ) : (
<form onSubmit={submit} noValidate className="min-h-0 overflow-y-auto">
<div className="space-y-5 px-5 py-5 sm:px-7">
<div>
<label

                  htmlFor="web-title"

                  className="mb-1.5 block text-sm font-semibold text-[#344054]"
>

                  Title <span className="text-red-600">*</span>
</label>
 
                <input

                  id="web-title"

                  value={title}

                  onChange={(event) => {

                    setTitle(event.target.value);

                    setErrors((current) => ({

                      ...current,

                      title: "",

                    }));

                  }}

                  placeholder="Enter a descriptive title"

                  className={`${inputClass} ${

                    errors.title ? "border-red-500" : ""

                  }`}

                />
 
                {errors.title && (
<p className={errorClass}>{errors.title}</p>

                )}
</div>
 
              <div>
<label

                  htmlFor="web-date"

                  className="mb-1.5 block text-sm font-semibold text-[#344054]"
>

                  Date <span className="text-red-600">*</span>
</label>
 
                <input

                  id="web-date"

                  type="date"

                  value={date}

                  onChange={(event) => {

                    setDate(event.target.value);

                    setErrors((current) => ({

                      ...current,

                      date: "",

                    }));

                  }}

                  className={`${inputClass} ${

                    errors.date ? "border-red-500" : ""

                  }`}

                />
 
                {errors.date && (
<p className={errorClass}>{errors.date}</p>

                )}
</div>
 
              <div>
<label className="mb-1.5 block text-sm font-semibold text-[#344054]">

                  Blog Image{" "}
<span className="text-xs font-normal text-[#667085]">

                    (optional)
</span>
</label>
 
                {previewUrl ? (
<div className="relative overflow-hidden rounded-lg border border-[#dfe3eb] bg-[#f2f4f7]">
<img

                      src={previewUrl}

                      alt="Cover preview"

                      className="h-auto max-h-44 w-full object-contain"

                    />
 
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-900/80 to-transparent px-4 py-3 text-white">
<div className="min-w-0">
<p className="truncate text-sm font-medium">

                          {image.name}
</p>
<p className="text-xs text-slate-200">

                          {(image.size / 1024).toFixed(1)} KB
</p>
</div>
 
                      <button

                        type="button"

                        onClick={() => {

                          setImage(null);

                          setPreviewUrl("");
 
                          if (fileInputRef.current) {

                            fileInputRef.current.value = "";

                          }

                        }}

                        className="ml-3 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-[#344054] hover:bg-red-600 hover:text-white"
>

                        Remove
</button>
</div>
</div>

                ) : (
<label

                    onDragOver={(event) => {

                      event.preventDefault();

                      setIsDragging(true);

                    }}

                    onDragLeave={() => setIsDragging(false)}

                    onDrop={(event) => {

                      event.preventDefault();

                      setIsDragging(false);

                      processImage(event.dataTransfer.files?.[0]);

                    }}

                    className={`flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed px-5 py-7 text-center transition ${

                      isDragging

                        ? "border-[#3064e8] bg-blue-50"

                        : errors.image

                        ? "border-red-400 bg-red-50/30"

                        : "border-[#d0d5dd] hover:border-[#3064e8] hover:bg-[#f8faff]"

                    }`}
>
<span className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#edf3ff] text-[#3064e8]">
<UploadIcon />
</span>
 
                    <span className="text-sm font-semibold text-[#3064e8]">

                      {isDragging

                        ? "Drop image to upload"

                        : "Click to upload or drag and drop"}
</span>
 
                    <span className="mt-1 text-xs text-[#667085]">

                      PNG, JPG, WEBP, or GIF up to 5 MB
</span>
 
                    <input

                      ref={fileInputRef}

                      type="file"

                      accept="image/png,image/jpeg,image/webp,image/gif"

                      onChange={(event) =>

                        processImage(event.target.files?.[0])

                      }

                      className="sr-only"

                    />
</label>

                )}
 
                {errors.image && (
<p className={errorClass}>{errors.image}</p>

                )}
</div>
 
              <div>
<div className="mb-1.5 flex items-center justify-between">
<label

                    htmlFor="web-content"

                    className="text-sm font-semibold text-[#344054]"
>

                    Content <span className="text-red-600">*</span>
</label>
 
                  <span className="text-xs text-[#98a2b3]">

                    {content.length} chars
</span>
</div>
 
                <textarea

                  id="web-content"

                  rows={6}

                  value={content}

                  onChange={(event) => {

                    setContent(event.target.value);

                    setErrors((current) => ({

                      ...current,

                      content: "",

                    }));

                  }}

                  placeholder="Write your post content here..."

                  className={`${inputClass} resize-y leading-relaxed ${

                    errors.content ? "border-red-500" : ""

                  }`}

                />
 
                {errors.content && (
<p className={errorClass}>{errors.content}</p>

                )}
</div>
</div>
 
            <footer className="flex flex-col-reverse gap-3 border-t border-[#e4e7ec] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
<p className="text-xs text-[#667085]">

                Fields marked <span className="text-red-600">*</span> are

                required. The cover image is optional.
</p>
 
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
<button

                  type="button"

                  onClick={close}

                  className="rounded-lg border border-[#d0d5dd] bg-white px-5 py-2.5 text-sm font-semibold text-[#344054] hover:bg-[#f9fafb]"
>

                  Cancel
</button>
 
                {submitError && (
<p

                    role="alert"

                    className="max-w-[260px] text-xs text-red-600 sm:self-center"
>

                    {submitError}
</p>

                )}
 
                <button

                  type="submit"

                  disabled={publishing}

                  className="rounded-lg border-b-2 border-b-[#f2c600] bg-[#3064e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2555cc] disabled:cursor-wait disabled:opacity-60"
>

                  {publishing ? "Publishing…" : "Publish Post"}
</button>
</div>
</footer>
</form>

        )}
</section>
</div>

  );

}

 
