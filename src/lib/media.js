// Keep folder separators intact and escape special characters in legacy filenames.
export function mediaUrl(key, cdn = import.meta.env?.VITE_CDN_URL ?? "") {
  return cdn.replace(/\/+$/, "") + "/" + key.split("/").map(encodeURIComponent).join("/");
}

export function mediaName(key, names) {
  return names && Object.hasOwn(names, key) ? names[key] : key.replace(/^\d+-/, "");
}
