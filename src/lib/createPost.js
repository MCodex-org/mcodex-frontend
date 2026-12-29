import { videoSource } from "./postMedia.js";

export const uploadRules = {
  images: { limit: 10, bytes: 10 * 1024 * 1024, accept: "image/*" },
  schems: { limit: 5, bytes: 300 * 1024, accept: ".litematic,.schem,.schematic,.nbt" },
  wdl: { limit: 1, bytes: 20 * 1024 * 1024, accept: ".zip" },
};

export function uploadError(kind, files) {
  const { limit, bytes, accept } = uploadRules[kind];
  if (files.length > limit) return "compose.tooMany";
  for (const file of files) {
    if (file.stored) continue;
    const supported = kind === "images" ? file.type.startsWith("image/") :
      accept.split(",").some(ext => file.name.toLowerCase().endsWith(ext));
    if (!supported || !file.size || file.size > bytes) return "compose.invalidFile";
  }
}

export function initialPost(lang) {
  return {
    lang, title: "", output: "", credits: "", description_html: "", description_json: null,
    designers: "", subs: [], tags: [], versions: [], images: [], schems: [], wdl: [],
    video_urls: [""], has_tutorial: false, allow_changes: true, allow_translations: true, allow_addons: true,
  };
}

function hasText(node) {
  return node?.text?.trim() || node?.content?.some(hasText);
}

export function postErrors(draft, translationOnly = false) {
  const errors = {};
  if (!draft.lang) errors.lang = "create_post.language_required";
  if (!draft.title.trim()) errors.title = "create_post.title_required";
  if (!draft.description_html || !hasText(draft.description_json)) errors.description = "create_post.desc_required";
  else if ([draft.description_html, JSON.stringify(draft.description_json)].some(s => new Blob([s]).size > 8192)) {
    errors.description = "compose.tooLong";
  }
  return translationOnly ? errors : { ...errors, ...sharedPostErrors(draft) };
}

export function sharedPostErrors(draft) {
  const errors = {};
  if (!draft.images.length) errors.images = "create_post.image_required";
  if (!draft.subs.length) errors.subs = "create_post.category_required";
  if (!draft.tags.length) errors.tags = "create_post.tag_required";
  if (!draft.schems.length && !draft.wdl.length) errors.downloads = "compose.downloadHint";
  if (draft.video_urls.some(url => url.trim() && !videoSource(url.trim()))) errors.videos = "compose.invalidVideo";
  if (draft.designers.split(",").some(name => [...name.trim()].length > 32)) errors.designers = "compose.longName";
  return errors;
}

export function translationData({ lang, title, output, credits, description_html, description_json }) {
  return { lang, title: title.trim(), output: output.trim(), credits: credits.trim(), description_html, description_json };
}

export function postFormData(draft) {
  const data = new FormData();
  data.set("translation", JSON.stringify(translationData(draft)));
  data.set("designers", draft.designers.trim());
  for (const key of ["images", "schems", "wdl", "subs", "tags", "versions"]) {
    for (const value of draft[key]) data.append(key, value);
  }
  const videos = draft.video_urls.map(url => url.trim().replace(/^\/\//, "")).filter(Boolean);
  for (const url of videos) data.append("video_urls", url);
  data.set("has_tutorial", String(videos.length > 0 && draft.has_tutorial));
  for (const key of ["allow_changes", "allow_translations", "allow_addons"]) {
    data.set(key, String(draft[key]));
  }
  return data;
}
