import { pageMetadata, renderPage } from "../src/lib/seo.js";

const defaults = {
  api: "https://api.mcodex.org",
  cdn: "https://cdn.mcodex.org",
};

// Static responses have their own rules in public/_headers.
function respond(request, body, status, type = "text/plain") {
  return new Response(request.method === "HEAD" ? null : body, {
    status,
    headers: {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "base-uri 'self'; object-src 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function sitemap(request, url, api) {
  const target = new URL("/sitemap.xml", api);
  const pages = url.searchParams.getAll("page");
  if (pages.length > 1 || (pages.length && !/^[1-9]\d{0,4}$/.test(pages[0]))) {
    return respond(request, "Not found", 404);
  }
  if (pages.length) target.searchParams.set("page", pages[0]);
  try {
    // Never forward visitor cookies, authorization or unrelated query parameters.
    const response = await fetch(target, {
      method: request.method, redirect: "error", signal: AbortSignal.timeout(10000),
    });
    if (response.status === 404) return respond(request, "Not found", 404);
    if (response.ok && /^(application|text)\/xml\b/i.test(response.headers.get("content-type") ?? "")) {
      return respond(request, response.body, 200, "application/xml");
    }
  } catch { /* Return a retryable error instead of the application shell. */ }
  return respond(request, "Sitemap unavailable", 503);
}

export default {
  async fetch(request, env) {
    if (!["GET", "HEAD"].includes(request.method)) return respond(request, "Method not allowed", 405);
    const url = new URL(request.url);
    const site = { api: env.API_ORIGIN || defaults.api, cdn: env.CDN_ORIGIN || defaults.cdn };
    if (url.pathname === "/sitemap.xml") return sitemap(request, url, site.api);

    // Existing assets have already been served by Cloudflare. Never substitute
    // the React shell for a missing viewer resource, script or discovery file.
    if (/^\/(?:assets|viewer|\.well-known|_vercel|api)\//.test(url.pathname)) {
      return respond(request, "Not found", 404);
    }

    const [shell, metadata] = await Promise.all([
      env.ASSETS.fetch(new URL("/", url.origin)),
      pageMetadata(url.pathname, site),
    ]);
    if (!shell.ok) return respond(request, "Page unavailable", 503);
    const html = renderPage(await shell.text(), metadata);
    return respond(request, html, metadata.status, "text/html");
  },
};
