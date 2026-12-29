import { mediaName } from "./media.js";
import { postErrors, sharedPostErrors, translationData } from "./createPost.js";

const fileColumns = { images: "image_urls", schems: "schem_urls", wdl: "wdl_urls" };
const selections = ["subs", "tags", "versions"];
const flags = ["allow_addons", "allow_translations", "allow_changes", "has_tutorial"];

export function editDraft(post) {
  const shared = {
    designers: post.designers.join(", "),
    video_urls: post.video_urls?.length ? post.video_urls : [""],
  };
  for (const key of [...flags, ...selections]) shared[key] = post[key];
  for (const [key, column] of Object.entries(fileColumns)) {
    shared[key] = (post[column] ?? []).map(stored => ({ stored, name: mediaName(stored, post.file_names) }));
  }
  const translations = Object.fromEntries(post.translations.map(tr => [
    tr.lang, { ...tr, credits: tr.credits ?? "", output: tr.output ?? "" },
  ]));
  return { shared, translations, revision: post.revision };
}

export function preferredLanguage(translations, requested, locale) {
  return [requested, locale, "en"].find(lang => Object.hasOwn(translations, lang)) ?? Object.keys(translations)[0];
}

function videoLinks(draft) {
  return draft.video_urls.map(url => url.trim().replace(/^\/\//, "")).filter(Boolean);
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function postChanges(original, shared, translations) {
  const changes = {};
  const before = original.shared;
  for (const key of flags) {
    if (shared[key] !== before[key]) changes[key] = shared[key];
  }
  if (shared.designers.trim() !== before.designers) changes.designers = shared.designers.trim();
  if (!same(videoLinks(shared), videoLinks(before))) changes.video_urls = videoLinks(shared);
  for (const key of selections) {
    if (!same([...shared[key]].sort(), [...before[key]].sort())) changes[key] = shared[key];
  }
  for (const key of Object.keys(fileColumns)) {
    const order = shared[key].map(file => file.stored ?? null);
    if (!same(order, before[key].map(file => file.stored))) changes[key] = order;
  }
  const edited = Object.values(translations).filter(tr => !same(tr, original.translations[tr.lang]));
  if (edited.length) changes.translations = edited.map(translationData);
  return changes;
}

export function editErrors(changes, shared) {
  const languages = {};
  for (const tr of changes.translations ?? []) {
    const errors = postErrors(tr, true);
    if (Object.keys(errors).length) languages[tr.lang] = errors;
  }
  // Legacy posts can have incomplete metadata. Validate the portions being changed.
  const errors = {};
  const invalid = sharedPostErrors(shared);
  for (const [field, key] of Object.entries({ images: "images", videos: "video_urls", designers: "designers" })) {
    if (invalid[field] && key in changes) errors[field] = invalid[field];
  }
  if (invalid.downloads && (changes.schems || changes.wdl)) errors.downloads = invalid.downloads;
  return { languages, errors };
}

export function editFormData(revision, changes, shared) {
  const data = new FormData();
  data.set("changes", JSON.stringify({ ...changes, revision }));
  for (const key of Object.keys(fileColumns)) {
    for (const file of shared[key]) {
      if (!file.stored) data.append(key, file);
    }
  }
  return data;
}
