import { mediaUrl } from "./media.js";

const site = "https://mcodex.org";
const pages = new Map([
  ["/posts", ["Minecraft schematics and builds", "Discover Minecraft farms and technical builds. Browse by version, compare outputs and download schematics or world saves."]],
  ["/forums", ["Minecraft community forums", "Ask questions about Minecraft farms, find troubleshooting tips and discuss builds with their designers."]],
  ["/tools/calculators", ["Technical Minecraft calculators", "Find slime chunks, convert Nether coordinates and plan storage, comparator signals and piglin bartering in Minecraft Java Edition."]],
  ["/extra", ["More Minecraft schematics", "Explore Minecraft builds from Minemev, RedenMC and Choculaterie in one place."]],
  ["/terms", ["Terms & Conditions", "Read the terms for using MCodex, sharing builds and participating in discussions."]],
  ["/privacy", ["Privacy Policy", "Learn how MCodex handles account data, published content and information shared with other services."]],
  ["/cookies", ["Cookie Policy", "Learn how MCodex uses cookies and local storage for sign-in and preferences."]],
]);

const fallback = {
  title: "MCodex",
  description: "Discover and share Minecraft schematics, farms and technical builds.",
  image: site + "/logo-512.png",
  type: "website",
  status: 200,
};

const privatePage = /^\/(?:login|register|createprofile|profilesettings|dashboard|staff|createpost|forums\/new|auth\/(?:verify-email|reset-password|callback\/(?:github|google))|(?:editpost|editpostfiles|addtranslation)\/[\w-]+|edittranslation\/[\w-]+\/[\w-]+|extra\/[\w-]+\/[\w-]+)$/;

// Only these routes can request public metadata. Never forward the visitor's cookies or query string.
export async function pageMetadata(pathname, { api, cdn, signal } = {}) {
  const path = pathname.replace(/\/+$/, "") || "/posts";
  const page = pages.get(path);
  if (page) return { ...fallback, title: page[0] + " · MCodex", description: page[1], canonical: site + path };
  if (privatePage.test(path)) return fallback;
  const match = /^\/(posts|forums|u)\/([\w-]{1,100})(\/forum)?$/.exec(path);
  if (!match || (match[3] && match[1] !== "posts")) {
    return { ...fallback, title: "Page not found · MCodex", status: 404 };
  }

  const [, kind, id, farmForum] = match;
  try {
    const response = await fetch(new URL(`/api/seo/${kind}/${id}`, api), {
      credentials: "omit", redirect: "error", signal: signal ?? AbortSignal.timeout(3000),
    });
    // An unlisted build has no public preview but its direct link must still load.
    if (response.status === 404) return fallback;
    if (!response.ok) throw new Error("Metadata unavailable");
    const { data } = await response.json();
    if (!data?.title) return fallback;
    const title = farmForum ? data.title + " discussion" : data.title;
    return {
      ...fallback,
      title: title + " · MCodex",
      description: farmForum ? `Ask questions and discuss ${data.title} on MCodex.`
        : data.description || (kind === "u" ? `Browse Minecraft builds by ${title}.` : fallback.description),
      canonical: site + path,
      type: kind === "u" ? "profile" : "article",
      image: data.image && cdn ? mediaUrl(data.image, cdn) : fallback.image,
    };
  } catch {
    // The app can still load independently when the metadata service is unavailable.
    return fallback;
  }
}

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function headTags(page) {
  const { canonical, title, description, image, type } = page;
  const tags = [
    ["name", "description", description],
    ["property", "og:site_name", "MCodex"],
    ["property", "og:type", type],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:image", image],
    ["name", "twitter:card", image === fallback.image ? "summary" : "summary_large_image"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description],
    ["name", "twitter:image", image],
  ];
  if (canonical) tags.push(["property", "og:url", canonical]);
  else tags.push(["name", "robots", "noindex, nofollow"]);
  const html = tags.map(([attr, key, value]) =>
    `<meta data-seo ${attr}="${key}" content="${escape(value)}">`);
  if (canonical) html.push(`<link data-seo rel="canonical" href="${escape(canonical)}">`);
  return html.join("\n    ");
}

export function renderPage(html, page) {
  const head = `<title data-seo>${escape(page.title)}</title>\n    ${headTags(page)}`;
  return html.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => `<!--seo-->${head}<!--/seo-->`);
}
