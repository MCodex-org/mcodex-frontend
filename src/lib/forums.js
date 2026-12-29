// Keep the public URL, API query and selected controls in agreement.
export function forumFilters(params, postId) {
  const kind = params.get("kind");
  const status = params.get("status");
  const label = params.get("label");
  const page = params.get("page");
  const search = params.get("search")?.replaceAll("\0", "").trim().slice(0, 160);
  const filters = {};
  if (postId) filters.post_id = postId;
  else if (["standalone", "farms"].includes(kind)) filters.kind = kind;
  if (["open", "closed"].includes(status)) filters.status = status;
  if (/^[1-9]\d{0,8}$/.test(label)) filters.label = label;
  if (search) filters.search = search;
  if (/^[1-9]\d{0,5}$/.test(page) && Number(page) > 1 && Number(page) <= 100000) filters.page = page;
  return filters;
}

export function forumParams(filters, patch) {
  const params = new URLSearchParams();
  const next = { ...filters, page: 1, ...patch };
  for (const key of ["kind", "status", "label", "search"]) {
    if (next[key]) params.set(key, next[key]);
  }
  if (next.page > 1) params.set("page", next.page);
  return params;
}

// A deleted permalink must not be fetched again. Keep other links and filters intact.
export function replyPageAfterDelete({ comment_page, comments }, deletedId, linkedId) {
  if (comments.length === 1) return Math.max(1, comment_page - 1);
  return deletedId === linkedId ? comment_page : null;
}
