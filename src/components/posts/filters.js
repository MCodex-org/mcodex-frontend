// Both post endpoints return up to 50 results per page.
export const POSTS_PER_PAGE = 50;
export const sortKeys = ["latest", "oldest", "total_votes", "downloads"];
export const emptyFilters = {
  recommended: false, schems: false, wdl: false, category: "", subcategory: "",
  version: "", tags: { with: [], without: [] }, otherLang: true,
};

function ids(param) {
  return [...new Set(param?.split(",").filter(value => /^[1-9]\d*$/.test(value)).map(Number))];
}

export function readPage(params) {
  const value = params.get("page");
  if (!/^[1-9]\d*$/.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger((page - 1) * POSTS_PER_PAGE) ? page : 1;
}

export function readFilters(params, otherLang) {
  const included = ids(params.get("with"));
  return {
    page: readPage(params),
    search: params.get("search") || "",
    by: params.get("by") === "output" ? "output" : "posts",
    sort: sortKeys.includes(params.get("sort")) ? params.get("sort") : "latest",
    recommended: params.get("recommended") === "true",
    schems: params.get("schems") === "true",
    wdl: params.get("wdl") === "true",
    category: ids(params.get("category"))[0] || "",
    subcategory: ids(params.get("subcategory"))[0] || "",
    version: ids(params.get("version"))[0] || "",
    tags: { with: included, without: ids(params.get("without")).filter(id => !included.includes(id)) },
    otherLang,
  };
}

export function writeFilters(filters) {
  const params = new URLSearchParams();
  for (const key of ["search", "category", "subcategory", "version", "recommended", "schems", "wdl"]) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.search) params.set("by", filters.by);
  if (filters.sort !== "latest") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", filters.page);
  for (const key of ["with", "without"]) {
    if (filters.tags[key].length) params.set(key, filters.tags[key].join(","));
  }
  return params;
}

export function toggleTag(tags, id, side) {
  const next = {
    with: tags.with.filter(item => item !== id),
    without: tags.without.filter(item => item !== id),
  };
  if (!tags[side].includes(id)) next[side].push(id);
  return next;
}
