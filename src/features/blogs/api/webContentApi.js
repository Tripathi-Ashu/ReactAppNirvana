/**

* webContentApi.js

*

* Reads and creates Web Content (structured content) using the Liferay Headless Delivery API.

*

* Create flow:

*  1. Fetch the Web Content structure and identify the Title, Date, Image and Content fields.

*  2. Upload the image to Documents and Media.

*  3. Create the article. The image field points at the uploaded document by its id.

*  4. Read the article back and check that the image field really holds the image.

*  5. If Liferay dropped the image, patch it in (with ALL fields, so nothing is lost),

*     read back again, and report the result in `imageLinked`.

*/
 
import { liferayFetch } from "../../../auth/liferayAuth";
 
// --------------------------------------------------

// CONFIGURATION

// --------------------------------------------------
 
const LIFERAY = (

  import.meta.env.VITE_LIFERAY_BASE_URL || "https://liferay.react.local.com"

).replace(/\/$/, "");
 
const SITE_ID = import.meta.env.VITE_LIFERAY_SITE_ID || "34208";

const STRUCTURE_ID = import.meta.env.VITE_LIFERAY_WEB_CONTENT_STRUCTURE_ID || "41941";

const LANG = "en-US";
 
// Exact field names of the structure (the "name" column printed by getContentStructure()).

const TITLE_FIELD_NAME = import.meta.env.VITE_LIFERAY_BLOG_TITLE_FIELD ||"Text47572059";

const DATE_FIELD_NAME = import.meta.env.VITE_LIFERAY_BLOG_DATE_FIELD || "Date19669219";

const IMAGE_FIELD_NAME = import.meta.env.VITE_LIFERAY_BLOG_IMAGE_FIELD || "Image69092986";

const BODY_FIELD_NAME = import.meta.env.VITE_LIFERAY_BLOG_CONTENT_FIELD || "RichText19214683";
 
// --------------------------------------------------

// COMMON LIFERAY REQUEST

// --------------------------------------------------
 
async function liferayRequest(path, options = {}) {

  try {

    return await liferayFetch(path, options);

  } catch (error) {

    console.error("Liferay error:", options.method || "GET", path, error.status, error.body);

    throw error;

  }

}
 
// --------------------------------------------------

// URL / FIELD HELPERS

// --------------------------------------------------
 
export function absoluteLiferayUrl(url) {

  if (!url) return null;

  try {

    return new URL(url, LIFERAY).href;

  } catch {

    return null;

  }

}
 
// Fields can be nested (field sets, repeatable fields): look at every level.

function flattenContentFields(fields = []) {

  return fields.flatMap((f) => [f, ...flattenContentFields(f.nestedContentFields ?? [])]);

}
 
// The image stored in an article's image field, or null when the field is empty.

export function getSavedImage(article, fieldName) {

  const field = flattenContentFields(article?.contentFields ?? []).find((f) => f.name === fieldName);

  const image = field?.contentFieldValue?.image;

  return image && (image.id || image.contentUrl) ? image : null;

}
 
export function getField(item, fieldName) {

  const field = flattenContentFields(item.contentFields ?? []).find((f) => f.name === fieldName);

  const value = field?.contentFieldValue;

  if (!value) return null;
 
  if (value.image?.contentUrl) {

    return {

      url: absoluteLiferayUrl(value.image.contentUrl),

      alt: value.image.description || value.image.title || "",

    };

  }

  return value.data ?? null;

}
 
export function mapArticle(item) {

  const fields = flattenContentFields(item.contentFields ?? []);

  const firstImageField = fields.find((f) => f.contentFieldValue?.image?.contentUrl);

  const image = firstImageField ? getField(item, firstImageField.name) : null;
 
  return {

    id: item.id,

    title: item.title,

    description: item.description ?? "",

    createdAt: item.dateCreated,

    modifiedAt: item.dateModified,

    author: item.creator?.name ?? "",

    image,

    fields: Object.fromEntries(fields.map((f) => [f.name, getField(item, f.name)])),

    raw: item,

  };

}
 
// --------------------------------------------------

// STRUCTURE

// --------------------------------------------------
 
function getLabel(label) {

  if (!label) return "";

  if (typeof label === "string") return label;

  return label[LANG] || label.en_US || Object.values(label)[0] || "";

}
 
async function getContentStructure() {

  const response = await liferayRequest(

    `/o/headless-delivery/v1.0/sites/${SITE_ID}/content-structures?page=1&pageSize=100`

  );
 
  const structure = (response.items ?? []).find((item) => String(item.id) === String(STRUCTURE_ID));

  if (!structure) throw new Error(`Content Structure ${STRUCTURE_ID} was not found.`);
 
  const fields = structure.contentStructureFields ?? [];

  if (!fields.length) throw new Error("No fields were found in the Liferay Content Structure.");
 
  console.table(

    fields.map((field) => ({

      name: field.name,

      label: getLabel(field.label),

      dataType: field.dataType,

      inputControl: field.inputControl,

      localizable: field.localizable,

    }))

  );
 
  return { structure, fields };

}
 
function findField(fields, configuredName, predicate, description) {

  if (configuredName) {

    const field = fields.find((f) => f.name === configuredName);

    if (!field) throw new Error(`Configured ${description} field "${configuredName}" was not found.`);

    if (!predicate(field)) {

      throw new Error(`Configured ${description} field "${configuredName}" has an unexpected data type.`);

    }

    return field;

  }
 
  const matches = fields.filter(predicate);

  if (matches.length === 1) return matches[0];

  if (matches.length === 0) {

    throw new Error(`Could not identify the ${description} field. Configure its exact field name.`);

  }

  throw new Error(

    `Multiple ${description} fields found: ${matches.map((f) => f.name).join(", ")}. ` +

      "Configure the exact field name in your environment variables."

  );

}
 
function identifyBlogFields(fields) {

  const titleField = findField(fields, TITLE_FIELD_NAME, (f) => f.dataType === "string", "title");

  const dateField = findField(fields, DATE_FIELD_NAME, (f) => f.dataType === "date", "date");

  const imageField = findField(fields, IMAGE_FIELD_NAME, (f) => f.dataType === "image", "image");

  const bodyField = findField(

    fields,

    BODY_FIELD_NAME,

    (f) => f.name !== titleField.name && f.dataType === "string",

    "content"

  );
 
  console.log("IDENTIFIED BLOG FIELDS:", {

    title: titleField.name,

    date: dateField.name,

    image: imageField.name,

    content: bodyField.name,

  });
 
  return { titleField, dateField, imageField, bodyField };

}
 
// --------------------------------------------------

// DATE

// --------------------------------------------------
 
function formatLiferayDate(date) {

  if (!date) throw new Error("Blog date is required.");

  if (date.includes("T")) return date;

  return `${date}T00:00:00Z`;

}
 
// --------------------------------------------------

// IMAGE

// --------------------------------------------------
 
// Uploads the file to Documents and Media and returns Liferay's Document.

async function uploadBlogImage(image) {

  if (!image) return null;
 
  const formData = new FormData();

  const fileName = `${Date.now()}-${image.name}`;

  formData.append("file", image, fileName);
 
  console.log("UPLOADING BLOG IMAGE:", fileName);
 
  const uploaded = await liferayRequest(`/o/headless-delivery/v1.0/sites/${SITE_ID}/documents`, {

    method: "POST",

    body: formData,

  });
 
  console.log("DOCUMENT UPLOAD RESPONSE:", JSON.stringify(uploaded, null, 2));
 
  if (!uploaded?.id) {

    throw new Error("Document upload did not return the document ID needed for the image field.");

  }

  return uploaded;

}
 
// Value for the structure's Image field. Liferay looks the file up by `id`.

//   "reference": id + alt text + title (what Liferay needs to link the file)

//   "full":      the whole ContentDocument as Liferay returns it

function imageFieldValue(document, title, shape, file) {

  const reference = {

    id: document.id,

    description: title.trim(),

    title: title.trim(),

  };
 
  if (shape === "reference") return reference;
 
  return {

    ...reference,

    contentType: "Document",

    contentUrl: document.contentUrl,

    encodingFormat: document.encodingFormat || file.type || "application/octet-stream",

    fileExtension: document.fileExtension || file.name.split(".").pop(),

    sizeInBytes: document.sizeInBytes ?? file.size,

  };

}
 
// --------------------------------------------------

// CREATE WEB CONTENT

// --------------------------------------------------
 
export async function createWebContent({ title, date, image, content }) {

  if (!title?.trim()) throw new Error("Blog title is required.");

  if (!date) throw new Error("Blog date is required.");

  if (!content?.trim()) throw new Error("Blog content is required.");
 
  console.log("STARTING BLOG CREATION...");
 
  const { fields } = await getContentStructure();

  const { titleField, dateField, imageField, bodyField } = identifyBlogFields(fields);
 
  const uploadedDocument = image ? await uploadBlogImage(image) : null;
 
  // Everything except the image.

  const baseFields = [

    { name: titleField.name, contentFieldValue: { data: title.trim() } },

    { name: dateField.name, contentFieldValue: { data: formatLiferayDate(date) } },

    { name: bodyField.name, contentFieldValue: { data: content.trim() } },

  ];
 
  const withImage = (shape) => [

    ...baseFields,

    ...(uploadedDocument

      ? [

          {

            name: imageField.name,

            contentFieldValue: { image: imageFieldValue(uploadedDocument, title, shape, image) },

          },

        ]

      : []),

  ];
 
  const description = content

    .replace(/<[^>]*>/g, " ")

    .replace(/\s+/g, " ")

    .trim()

    .slice(0, 255);
 
  const payload = {

    title: title.trim(),

    description,

    contentStructureId: Number(STRUCTURE_ID),

    contentFields: withImage("reference"),

  };
 
  console.log("FINAL WEB CONTENT PAYLOAD:", JSON.stringify(payload, null, 2));
 
  // Do not send contentFieldValue_i18n or title_i18n.

  const created = await liferayRequest(`/o/headless-delivery/v1.0/sites/${SITE_ID}/structured-contents`, {

    method: "POST",

    headers: { "Content-Type": "application/json", "Accept-Language": LANG },

    body: JSON.stringify(payload),

  });
 
  console.log("ARTICLE CREATE RESPONSE:", JSON.stringify(created, null, 2));
 
  if (!created?.id) {

    throw new Error("Liferay accepted the request but did not return an article ID.");

  }
 
  const readBack = () =>

    liferayRequest(`/o/headless-delivery/v1.0/structured-contents/${created.id}`, {

      headers: { "Accept-Language": LANG },

    });
 
  let saved = await readBack();

  console.log("ARTICLE READ-BACK RESPONSE:", JSON.stringify(saved, null, 2));
 
  // ---- Is the image really in the article's image field? ----

  let imageLinked = !uploadedDocument || Boolean(getSavedImage(saved, imageField.name));
 
  if (!imageLinked) {

    console.warn(

      "Image was uploaded but the article's image field is empty. Patching it in (all fields are sent so nothing is overwritten)."

    );
 
    // PATCH with every field: a partial contentFields array could replace the others.

    await liferayRequest(`/o/headless-delivery/v1.0/structured-contents/${created.id}`, {

      method: "PATCH",

      headers: { "Content-Type": "application/json", "Accept-Language": LANG },

      body: JSON.stringify({ contentFields: withImage("full") }),

    });
 
    saved = await readBack();

    console.log("ARTICLE READ-BACK AFTER PATCH:", JSON.stringify(saved, null, 2));

    imageLinked = Boolean(getSavedImage(saved, imageField.name));

  }
 
  if (!imageLinked) {

    console.error(

      "IMAGE NOT LINKED: the document exists in Documents and Media, but Liferay did not store it in the article.",

      { articleId: created.id, documentId: uploadedDocument.id, imageField: imageField.name }

    );

  }
 
  const verification = {

    articleId: saved.id,

    title: getField(saved, titleField.name),

    date: getField(saved, dateField.name),

    content: getField(saved, bodyField.name),

    image: getSavedImage(saved, imageField.name),

  };

  console.log("BLOG FIELD VERIFICATION:", JSON.stringify(verification, null, 2));
 
  if (!verification.title || !verification.date || !verification.content) {

    console.error("WARNING: One or more blog fields were not persisted correctly.", verification);

  }
 
  // imageLinked === false means: article exists, image is only in Documents and Media.

  return { ...mapArticle(saved), imageLinked };

}
 
// --------------------------------------------------

// FETCH WEB CONTENT

// --------------------------------------------------
 
export async function fetchWebContent({ page = 1, pageSize = 20, signal } = {}) {

  const params = new URLSearchParams({

    page: String(page),

    pageSize: String(pageSize),

    sort: "dateModified:desc",

  });
 
  if (STRUCTURE_ID) params.set("filter", `contentStructureId eq ${STRUCTURE_ID}`);
 
  const data = await liferayRequest(

    `/o/headless-delivery/v1.0/sites/${SITE_ID}/structured-contents?${params}`,

    { signal }

  );
 
  return {

    items: (data.items ?? []).map(mapArticle),

    page: data.page,

    pageSize: data.pageSize,

    totalCount: data.totalCount,

    lastPage: data.lastPage,

  };

}
 