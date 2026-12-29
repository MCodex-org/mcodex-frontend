// Convert supported video links to player URLs without retaining tracking or autoplay parameters.
export function videoSource(link) {
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(link) ? link : "https://" + link.replace(/^\/\//, ""));
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(url.protocol)) return null;

  const host = url.hostname.replace(/^(www|m)\./, "");
  const [path, code] = url.pathname.split("/").filter(Boolean);
  if (host === "bilibili.com") {
    const id = url.pathname.match(/\bBV[\da-z]+\b/i)?.[0] ?? url.searchParams.get("bvid");
    if (!/^BV[\da-z]+$/i.test(id ?? "")) return null;
    return { provider: "Bilibili", src: `https://player.bilibili.com/player.html?bvid=${id}&page=1&autoplay=0` };
  }

  if (!["youtu.be", "youtube.com", "youtube-nocookie.com"].includes(host)) return null;
  const id = host === "youtu.be" ? path
    : ["embed", "shorts", "live"].includes(path) ? code : url.searchParams.get("v");
  if (!/^[\w-]{11}$/.test(id ?? "")) return null;
  return { provider: "YouTube", src: `https://www.youtube-nocookie.com/embed/${id}` };
}
