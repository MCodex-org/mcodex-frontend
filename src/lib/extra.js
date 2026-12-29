import { readPage } from "../components/posts/filters.js";

export const extraSources = [
  { id: "minemev", name: "Minemev", color: "bg-emerald-400" },
  { id: "redenmc", name: "RedenMC", color: "bg-rose-400" },
  { id: "choculaterie", name: "Choculaterie", color: "bg-sky-400" },
];
export const extraSorts = ["newest", "oldest", "popular", "downloads"];

function chosenSources(ids) {
  const sources = extraSources.map(source => source.id).filter(id => ids.includes(id));
  return sources.length === extraSources.length ? [] : sources;
}

export function extraFilters(params) {
  const sort = params.get("sort");
  const sources = params.get("sources")?.split(",") ?? [];
  return {
    page: readPage(params),
    search: params.get("search")?.trim().slice(0, 160) || "",
    sort: extraSorts.includes(sort) ? sort : "newest",
    sources: chosenSources(sources),
  };
}

export function extraParams(filters, patch) {
  // Source toggles apply to the current page. Search and sort start a fresh API result set.
  const reset = patch.search !== undefined || patch.sort !== undefined;
  const { page, search, sort, sources } = { ...filters, page: reset ? 1 : filters.page, ...patch };
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (sort !== "newest") params.set("sort", sort);
  const selected = chosenSources(sources);
  if (selected.length) params.set("sources", selected.join(","));
  if (page > 1) params.set("page", page);
  return params;
}

export function httpsUrl(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return;
  const url = new URL(value);
  if (url.protocol === "https:" && !url.username && !url.password) return url.href;
}

// External catalogs supply names instead of MCodex release IDs. Only merge neighboring
// numbers at the same precision, keeping wildcard groups and exact releases separate.
export function extraVersions(names) {
  const groups = [];
  for (const name of new Set(names)) {
    const match = /^(\d+\.(?:\d+\.)?)(\d+)(\.x)?$/.exec(name);
    const last = groups.at(-1);
    const number = Number(match?.[2]);
    if (match && last?.prefix === match[1] && last.wildcard === match[3] && Math.abs(last.number - number) === 1) {
      if (number < last.number) {
        last.end ??= last.start;
        last.start = name;
      } else last.end = name;
      last.number = number;
    } else {
      groups.push({ start: name, prefix: match?.[1], number, wildcard: match?.[3] });
    }
  }
  return groups.map(({ start, end }) => end ? `${start} – ${end}` : start);
}

// Source IDs can overlap. Generated RedenMC builds also use a different vendor alias in search.
export function extraPost(post, language) {
  const vendor = post.vendor === "LitematicaGen" ? "redenmc" : post.vendor;
  const source = extraSources.find(item => item.id === vendor);
  if (!source || !post.uuid || !/^[\w-]+$/.test(post.uuid)) return null;
  const locale = language === "zh" ? "zh-hans" : language;
  const details = Array.isArray(post.tag_details) ? post.tag_details.filter(Boolean) : [];
  const names = Array.isArray(post.tags) ? post.tags.filter(name => typeof name === "string") : [];
  const tags = details.length ? details.map(tag => ({
    id: tag.id, name: tag.translations?.[locale] || tag.display_name || tag.name,
  })) : names.map(name => ({
    id: [...name].reduce((id, char) => (id * 31 + char.codePointAt(0)) % 65536, 1), name,
  }));
  return {
    id: post.uuid, title: post.post_name, source, tags: tags.filter(tag => typeof tag.name === "string"),
    owner: {
      display_name: typeof post.User === "string" ? post.User.trim() : "",
      picture: httpsUrl(post.user_picture) || httpsUrl(post.userProfilePictureUrl),
    },
    thumbnail: httpsUrl(post.images?.[0]) || httpsUrl(post.thumbnail_url),
    versionLabels: extraVersions(Array.isArray(post.versions) ? post.versions.filter(v => typeof v === "string") : []),
    output: typeof post.output === "string" ? post.output : undefined,
    publishedAt: post.published_at, downloads: post.downloads,
    redirect: vendor === "redenmc" ? redenLink(post.url_redirect, post) : undefined,
  };
}

const profiles = {
  minemev: "https://minemev.com/u/",
  redenmc: "https://redenmc.com/@",
  choculaterie: "https://choculaterie.com/users/",
};

export function extraDetails(data, vendor, id, language) {
  if (typeof data?.post_name !== "string" || !data.post_name.trim()) return null;
  // Minemev omits the vendor on its own posts. Keep the route as the file source.
  const post = extraPost({
    ...data, vendor, uuid: id,
    lite_type: data.vendor === "LitematicaGen" ? data.vendor : data.lite_type,
  }, language);
  if (!post) return null;
  const images = Array.isArray(data.images) ? data.images.map(httpsUrl).filter(Boolean) : [];
  if (!images.length && post.thumbnail) images.push(post.thumbnail);
  const name = post.owner.display_name;
  return {
    ...post,
    profileUrl: name ? profiles[post.source.id] + encodeURIComponent(name) : undefined,
    creators: typeof data.creators === "string" ? data.creators.trim() : "",
    images: [...new Set(images)],
    videos: data.yt_link ? [data.yt_link] : [],
    description: [data.description_md, data.description].find(value => typeof value === "string" && value.trim())?.trim(),
  };
}

function redenLink(value, post) {
  const url = httpsUrl(value);
  if (url?.startsWith("https://redenmc.com/")) return url;
  // Some catalog entries omit the URL even though the file is only available on RedenMC.
  if (post.vendor === "LitematicaGen" || post.lite_type === "LitematicaGen") {
    return "https://redenmc.com/litematica/" + encodeURIComponent(post.uuid);
  }
}
